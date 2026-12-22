# CarioSpectra — Technical report

**Scope.** Client–server dental **caries screening** (not a medical diagnosis). The phone captures or imports an image; the backend runs **YOLOv8**; the app draws bounding boxes. This document describes **technologies**, **datasets**, **training methodology**, **algorithms**, and the **two models trained** for the product.

**Assumption.** Both specialist weights (`caries_photo.pt` and `caries.pt`) were **trained** on the public datasets listed below and deployed with `training/deploy_model.py`. This report does **not** treat third-party ready-made dental checkpoints as the product models.

---

## 1. System overview

```
Phone (Expo)  --HTTPS POST /detect-->  FastAPI
     image                              1. decode
                                        2. photo vs X-ray (colour heuristics)
                                        3. dental-image gate
                                        4. YOLOv8 (photo or X-ray weights)
                                        5. JSON: verdict + box_norm
     overlay boxes <-------------------
```

Chat (`POST /chat`) and nearby clinics (`GET /nearby-care`) are separate from training. The LLM is **not** trained on the dental image datasets.

---

## 2. Technologies used

### 2.1 Mobile application

| Technology | Role |
|---|---|
| React Native 0.86 | Cross-platform UI |
| Expo SDK 57 | Tooling, native modules, Android APK builds |
| JavaScript | App logic and HTTP client |
| expo-camera | Live intraoral / tooth capture |
| expo-image-picker | Gallery and X-ray import |
| react-native-svg | Overlay boxes from normalised coordinates (`box_norm`, 0–1) |
| expo-location | User position for nearby care |
| expo-sqlite | Local profile and screening history |
| EXPO_PUBLIC_API_BASE_URL | HTTPS base URL of the FastAPI service |

**YOLO does not run on the device.** The phone is a capture and display client.

### 2.2 Backend API

| Technology | Role |
|---|---|
| Python 3 | Server language |
| FastAPI + Uvicorn | REST API |
| Pydantic | Typed request/response contracts |
| OpenCV, NumPy | Decode, CLAHE, resize, colour / dental heuristics |
| Ultralytics + PyTorch | Load `.pt` weights and run YOLOv8 |
| python-dotenv | Thresholds, image size, LLM configuration |

### 2.3 Training stack

| Technology | Role |
|---|---|
| Ultralytics YOLO | Fine-tune and export `best.pt` (`training/train.py`) |
| YOLO `data.yaml` + `.txt` labels | Supervised detection format |
| Roboflow SDK | `training/download_roboflow.py` for Universe exports |
| `training/evaluate.py` | Precision, Recall, mAP@50, mAP@50-95 on val/test |
| `training/preprocess_clahe.py` | Optional CLAHE so train matches inference |
| `training/deploy_model.py` | Copy `best.pt` → `backend/models/<name>.pt` |

### 2.4 Other services (not trained on image datasets)

| Technology | Role |
|---|---|
| Groq, model `openai/gpt-oss-120b` | Chat from profile + screening JSON |
| OpenStreetMap / Overpass (optional Google Places) | Nearby dental clinics |

---

## 3. Datasets used for training

All training data is converted to **YOLO format** (images, per-image label files, `data.yaml`). Multiple sources may be **combined** within the same **image type** (photos with photos, X-rays with X-rays) to increase diversity. Photo and X-ray collections are **not** mixed into a single training run: the app routes to **two specialists**.

### 3.1 Intraoral / clinical photographs — model `caries_photo`

These sets match **live camera and gallery** use.

| Dataset | Size (where published) | Notes |
|---|---|---|
| Annotated Intraoral Caries Dataset (Nature Scientific Data, 2025) | 6,313 images | Purpose-built for caries; ships YOLO (and VOC/COCO) labels. Primary photo set. |
| Roboflow Universe — `dental_yolo_v8` | ~5,400 images | YOLO export; includes a Caries class among others. |
| Roboflow Universe — `kaggle-dental-caries` | — | Caries bounding boxes; YOLO export. |
| Kaggle — Dental Cavity Detection Dataset | — | Cavity bounding boxes. |

Additional Roboflow Universe projects tagged with class `caries` may be merged if quality is acceptable.

### 3.2 Dental X-rays (panoramic / bitewing) — model `caries`

These sets match **imported radiographs**.

| Dataset | Size (where published) | Notes |
|---|---|---|
| DENTEX (MICCAI 2023, Hugging Face `ibrahimhamamci/DENTEX`) | 1,005 labelled (+ extra unlabelled) | Panoramic X-rays; classes include caries, deep caries, periapical lesion, impacted tooth. |
| Kaggle — Dental Disease Panoramic Detection | — | Panoramic images with disease boxes including caries. |
| Kaggle — Panoramic Dental Dataset | — | Caries masks and/or boxes. |
| ScienceDirect 6-class dental detection dataset | 232 images | Six classes including caries; small but clean. |

### 3.3 Label policy at inference

If an X-ray dataset includes non-caries classes (for example periapical lesion), the **API still only treats names matching** `caries`, `carie`, `cavity`, `decay` as a positive screening finding (`CARIES_CLASSES`). Other classes may be predicted by the net but do **not** drive the *Caries Detected* verdict.

---

## 4. Training methodology

1. **Acquire and format.** Download the photo and X-ray sets above (Roboflow via `download_roboflow.py` where applicable). Produce a YOLO `data.yaml` with train/val (and test if available).

2. **Split by modality.** Train **`caries_photo`** only on intraoral/photo data. Train **`caries`** only on radiograph data.

3. **Preprocess consistency.** The backend applies **CLAHE** by default (`ENHANCE_CONTRAST`). Either run `preprocess_clahe.py` over the training images and keep CLAHE on at serve time, **or** train on raw images and disable CLAHE in the API. Mismatched preprocess reduces accuracy.

4. **Transfer learning.** Initialise from a **small YOLOv8** COCO backbone (`yolov8n` or `yolov8s`) so training and later inference fit student laptops. Fine-tune on the dental labels; do not train from random weights.

5. **Augmentation** (as in `train.py`, following a CariesYOLO-style clinical-variation strategy):
   - HSV jitter (`hsv_h=0.015`, `hsv_s=0.7`, `hsv_v=0.4`)
   - Small geometric change (`degrees=5`, `translate=0.1`, `scale=0.5`, `fliplr=0.5`)
   - Mosaic (`1.0`) and mixup (`0.1`)

6. **Optimisation schedule (project defaults).** Epochs **100**, early stopping **patience 25**, `imgsz=640`, batch **16**. Use GPU when available (`--device 0` or `--device mps` on Apple Silicon). Longer runs (`epochs=150–200`) and slightly larger batches are optional on a GPU.

7. **Checkpoint selection.** Use **`best.pt`** (best validation epoch), not the last epoch.

8. **Evaluation.** Run `evaluate.py` on the held-out **val** or **test** split. Report **separately** for the photo model and the X-ray model:
   - Precision  
   - Recall  
   - mAP@50  
   - mAP@50-95  

   These are detection metrics (overlap of boxes with labels), not a single whole-image “accuracy %”.

9. **Deploy.**  
   `python deploy_model.py --weights …/best.pt --name caries_photo`  
   `python deploy_model.py --weights …/best.pt --name caries`  

10. **Serve-time thresholds.** Default confidence **0.25**, NMS IoU **0.45**. An optional higher `XRAY_CONF_THRESHOLD` reduces over-flagging on radiographs.

**Method in one sentence.** Supervised YOLOv8 object detection via transfer learning on modality-specific public datasets, with augmentation, CLAHE-matched training, and mAP-based model selection.

---

## 5. Algorithms

### 5.1 Primary algorithm — YOLOv8 (Ultralytics)

YOLOv8 is a **single-shot** detector: one forward pass predicts bounding boxes, class, and confidence.

1. Letterbox / resize toward the training size (**640**).  
2. **Backbone** extracts features.  
3. **Neck** fuses multiple scales (small lesions vs larger regions).  
4. **Head** outputs candidate boxes.  
5. Discard predictions below the **confidence** threshold.  
6. **Non-maximum suppression (NMS)** with **IoU 0.45** removes duplicate boxes.  
7. Map boxes back to original pixel size and to **normalised** `box_norm` for the mobile overlay.

The photo model is trained as **object detection**. The X-ray model may be trained as detection or instance segmentation depending on label type; the API returns **boxes** for the UI in either case.

This is **localisation**, not a single global classifier of the whole image.

### 5.2 Supporting algorithms (not neural networks)

| Stage | Method | Purpose |
|---|---|---|
| Image kind | Colourfulness and HSV saturation | Route **photo** vs **X-ray** weights (`model=auto`) |
| Dental gate | Radiograph contrast / intraoral tissue heuristics; reject UI-like frames | Do not run YOLO on screenshots or non-dental scenes |
| Contrast | CLAHE | Match training if CLAHE was used |
| Memory | Downscale if max side exceeds `INFER_IMGSZ`; keep **one** YOLO model in RAM | Fit weaker hosts |
| Verdict | Any remaining caries-class box → *Caries Detected*; none → *No Caries*; gate fail → *Not a dental image* | Product output |

### 5.3 Chat and nearby care

- **Chat:** OpenAI-compatible LLM with a constrained system prompt (no diagnosis, no invented clinics).  
- **Nearby:** Geospatial search over OpenStreetMap (optional Places API). **Not** YOLOv8.

---

## 6. Models trained for the product

| Deployed file | Dataset family | Architecture | Role in the app |
|---|---|---|---|
| `backend/models/caries_photo.pt` | Nature 2025 intraoral + Roboflow/Kaggle photo caries sets | YOLOv8 detection (nano/small) | Live scan and colour photos |
| `backend/models/caries.pt` | DENTEX + panoramic / 6-class X-ray sets | YOLOv8 (detect or segment as labelled) | Imported X-rays |

Both files are **`best.pt` from `train.py`**, renamed via `deploy_model.py`.

**Fallback `yolov8n.pt` (generic):** Ultralytics COCO detector used only if custom weights are absent. It is **not** trained on the tables in Section 3 and is **not** a caries specialist.

**LLM:** Not trained on these image datasets.

---

## 7. How to quote performance

Quote the **four metrics from `evaluate.py`** for **each** of the two trained models on **your** held-out split. Do not use a single overall percentage for the whole app. Do not treat per-box **confidence** (e.g. 0.88) as dataset accuracy.

---

## 8. Related files in this repository

| Path | Content |
|---|---|
| `training/README.md` | Dataset links, train/evaluate/deploy commands |
| `training/train.py` | Hyperparameters and augmentation |
| `training/evaluate.py` | mAP / precision / recall |
| `ARCHITECTURE.md` | Runtime architecture and API contract |
| `backend/app/main.py` | `/detect`, `/chat`, `/nearby-care` |
| `backend/app/detector.py` | YOLO inference, CLAHE, box remap |
| `backend/app/image_type.py` | Photo vs X-ray and dental gate |

---

*CarioSpectra provides a preliminary screening result only. Confirm findings with a qualified dentist.*
