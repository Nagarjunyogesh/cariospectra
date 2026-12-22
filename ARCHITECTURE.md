# CarioSpectra — Architecture

CarioSpectra is a mobile dental-caries screening system: a phone app captures or
imports a dental image, a backend service runs a YOLO detection model, and the
app draws bounding boxes + confidence scores over the image. It is a
**preliminary screening aid, not a diagnosis.**

There are **three runtime tiers** (mobile app, backend API, model layer) plus one
**offline training pipeline** that produces the models.

```
┌──────────────────────────────────────────────────────────────────────────┐
│  ① MOBILE APP           ② BACKEND API              ③ MODEL LAYER           │
│  (React Native/Expo)    (FastAPI, Python)          (Ultralytics YOLO)      │
│                                                                            │
│ ┌───────────────┐ HTTPS ┌────────────────┐       ┌───────────────────┐   │
│ │ Home + picker │ ────► │  /detect        │ ────► │ Model registry    │   │
│ │ Camera        │ image │  /models        │       │  • caries (xray)  │   │
│ │ Gallery/X-ray │ ◄──── │  /models/active │ ◄──── │  • caries_photo   │   │
│ │ Result (boxes)│ JSON  │  /health        │       │  • generic (fb)   │   │
│ └───────────────┘       └────────────────┘       └───────────────────┘   │
│                                                            ▲               │
│  ④ TRAINING PIPELINE (offline / GPU) ──── best.pt ─────────┘               │
│     dataset → train.py → evaluate.py → deploy_model.py → models/*.pt        │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## ① Mobile app (`mobile/`)

React Native (Expo SDK 57). A lightweight state machine drives screens — no
navigation library.

```
App.js                      root controller; screen state: home→camera→loading→result
│   on launch: checkHealth() + listModels() → populate model picker
│   runDetection(uri): POST image → set result → show Result screen
├─ src/config.js            API_BASE_URL (your machine's LAN IP)
├─ src/api.js               detectCaries(uri, model) · checkHealth() · listModels()
├─ src/theme.js             colors / spacing / radius tokens
├─ src/screens/
│    HomeScreen.js          model picker + 3 input cards + status + disclaimer
│    CameraScreen.js        expo-camera live capture with framing guide
│    ResultScreen.js        annotated image + verdict badge + detection list
└─ src/components/
     ModelSelector.js       horizontal chips to switch model per scan
     AnnotatedImage.js      Image + react-native-svg rectangles from box_norm
     PrimaryButton.js       shared button
     Disclaimer.js          "not a diagnosis" notice
```

**Inputs (all three):** live camera (`expo-camera`), gallery + X-ray import
(`expo-image-picker`). **Output:** `AnnotatedImage` scales the backend's
normalized boxes (`box_norm`, 0–1) to the on-screen image size so overlays align
at any scale.

---

## ② Backend API (`backend/app/`)

FastAPI inference service.

```
main.py        routes + request validation + response assembly
detector.py    CariesDetector (per-model wrapper) + the model registry
config.py      env-driven settings (thresholds, CLAHE, CARIES_CLASSES, paths)
schemas.py     Pydantic response models (typed API contract)
models/        *.pt weights (each file = one selectable model)
scripts/       get_model.py — fetch a pretrained model by URL or Roboflow
```

### Endpoints
| Method + path | Purpose |
|---|---|
| `GET /` | Service banner + disclaimer |
| `GET /health` | Status + active model + class names |
| `GET /models` | List selectable models + which is active |
| `POST /models/active` | Set the server-wide default model (and warm it) |
| `POST /detect` | Multipart `image` (+ optional `model`) → detections JSON |

### Request lifecycle (`POST /detect`)
```
1. validate content-type is image/* and size ≤ 15 MB
2. OpenCV imdecode → BGR ndarray
3. CLAHE contrast enhancement (config ENHANCE_CONTRAST; helps low-contrast X-rays)
4. YOLO.predict(conf, iou, imgsz)                       ← chosen model
5. filter detections to caries-type classes (CARIES_CLASSES); drop e.g. "Tooth"
6. convert boxes to absolute + normalized (box_norm), sort by confidence
7. verdict = "Caries Detected" if any survive else "No Caries"
8. return DetectResponse { model, model_type, verdict, count, detections[],
                           inference_ms, disclaimer }
```

### Response shape (`DetectResponse`)
```jsonc
{
  "model": "caries_photo",
  "model_type": "caries",           // or "generic-fallback"
  "model_name": "caries_photo.pt",
  "image_width": 1280, "image_height": 960,
  "verdict": "Caries Detected",
  "count": 2,
  "detections": [
    { "label": "Caries", "confidence": 0.88, "is_caries": true,
      "box": {"x1":..,"y1":..,"x2":..,"y2":..},
      "box_norm": {"x1":0.31,"y1":0.22,"x2":0.37,"y2":0.30} }
  ],
  "inference_ms": 88.4,
  "disclaimer": "..."
}
```

---

## ③ Model layer — registry & switching

`detector.py` turns the `models/` directory into a live registry.

- **Discovery:** every `*.pt` in `backend/models/` becomes a selectable model
  whose name is the filename stem (`caries.pt` → `caries`). The generic
  `yolov8n` fallback is always offered (name `generic`).
- **Selection:** `/detect` accepts a per-request `model` field (the app sends the
  picker choice); `/models/active` sets a server-wide default. Default resolves
  to a file named `caries`, else any custom model, else `generic`.
- **Caching:** each model is lazily loaded on first use and cached.
- **Caries-class awareness:** for multi-class models, only classes matching
  `CARIES_CLASSES` count toward the verdict (single-class models auto-qualify;
  the generic fallback treats all classes as findings for demo purposes).

### Installed models
| Registry name | Weights | Task | Best for | Counted as caries |
|---|---|---|---|---|
| `caries` (default) | nsitnov/8024 (HF, Apache-2.0) | segmentation | X-rays / panoramic | Caries, Periapical lesion |
| `caries_photo` | Germanov (GitHub, GPL-3.0) | detection | intraoral photos | Caries, Cavity |
| `generic` | yolov8n | detection | demo / plumbing | (all — fallback only) |

---

## ④ Training pipeline (`training/`) — offline

Produces new models that drop straight into the registry.

```
download_roboflow.py   pull a YOLO-format caries dataset (Roboflow)
train.py               fine-tune YOLOv8/YOLO11 (+ augmentation) → runs/.../best.pt
evaluate.py            Precision / Recall / mAP@50 / mAP@50-95
preprocess_clahe.py    optional: match training images to inference CLAHE
deploy_model.py --name copy best.pt → backend/models/<name>.pt (switchable)
```

Recommended datasets and accuracy tips: see [`training/README.md`](training/README.md).

---

## Tech stack

| Layer | Technology |
|---|---|
| Mobile | React Native 0.86, Expo SDK 57, react-native-svg, expo-camera, expo-image-picker |
| API | FastAPI, Uvicorn, Pydantic, python-multipart |
| ML inference | Ultralytics YOLO (v8/v11), PyTorch, OpenCV (CLAHE), NumPy, Pillow |
| Training | Ultralytics, Roboflow SDK |
| Data sources | Roboflow Universe, Kaggle, HuggingFace (DENTEX), Nature 2025 intraoral set |

---

## Runtime topology (development)

```
Laptop:  uvicorn app.main:app --host 0.0.0.0 --port 8000   (model warmed at startup)
Phone:   Expo Go → app → http://<laptop-LAN-IP>:8000        (same Wi-Fi)
```

- `--host 0.0.0.0` exposes the API on the LAN so the phone can reach it.
- `mobile/src/config.js` `API_BASE_URL` must point at the laptop's LAN IP.
- Simulators: iOS → `localhost`; Android emulator → `10.0.2.2`.

---

## Key design decisions

- **Backend inference (not on-device):** simpler to build, reuses the team's
  Python/YOLO stack, lets models be swapped/retrained without app updates.
- **Normalized boxes:** the app is resolution-agnostic; overlays always align.
- **Model registry over a single model:** pretrained and custom-trained models
  coexist and are switchable at runtime — no redeploy to change models.
- **CLAHE preprocessing:** targets the low-contrast / small-lesion problem noted
  in the CariesYOLO reference paper; must be kept consistent between train/infer.
- **Screening, not diagnosis:** every result carries a disclaimer.
```
