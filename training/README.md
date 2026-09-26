# CarioSpectra — Training your own caries model

Yes — you can train the detector on your own data, and this is how you get real,
higher accuracy. The workflow is three steps:

```
   ┌────────────┐      ┌────────────┐      ┌─────────────────────────┐
   │ 1. Dataset │  ──► │ 2. Train   │  ──► │ 3. Deploy best.pt into   │
   │  (YOLO fmt)│      │ (train.py) │      │  backend/models/caries.pt│
   └────────────┘      └────────────┘      └─────────────────────────┘
```

The trained weights load straight into the backend — **no code changes**.
Ultralytics auto-detects whether it's YOLOv8 or YOLO11.

---

## Setup

Reuse the backend venv (it already has `ultralytics`), or make a fresh one:

```bash
cd training
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt        # ultralytics + roboflow
```

> **GPU strongly recommended.** On CPU, training is slow. Free options: **Google
> Colab** or **Kaggle Notebooks** (both give a free GPU) — see *Colab* below.
> Apple Silicon: pass `--device mps`.

---

## Step 1 — Get a dataset (YOLO format)

Your dataset needs images + YOLO `.txt` labels and a `data.yaml`. Easiest path is
**Roboflow Universe**, which exports ready-to-train YOLO datasets:

```bash
export ROBOFLOW_API_KEY=xxxxxxxx        # free key from roboflow.com
python download_roboflow.py --workspace <ws> --project <proj> --version <n>
```

If you assemble data by hand, follow the layout in
[`data.example.yaml`](data.example.yaml).

### Recommended public datasets

Pick based on the image type you care about. You can also **combine** several to
increase size and diversity (the single biggest lever on accuracy).

#### Intraoral photos (real tooth pictures — matches phone camera use)

| Dataset | Size | Notes |
|---|---|---|
| [Annotated Intraoral Caries Dataset (Nature Sci. Data, 2025)](https://www.nature.com/articles/s41597-025-05647-9) | 6,313 imgs | Purpose-built for caries detection; ships **YOLO + VOC + COCO** labels. YOLOv8s baseline mAP ≈ 0.84. **Best single starting point.** |
| [Roboflow — `dental_yolo_v8`](https://universe.roboflow.com/dental-o0312/dental_yolo_v8) | 5.4k imgs | 12 classes incl. Caries; YOLO-ready export. |
| [Roboflow — `kaggle-dental-caries`](https://universe.roboflow.com/jb-okcsk/kaggle-dental-caries) | — | Caries bounding boxes, one-click YOLO export. |
| [Roboflow — Caries search (browse many)](https://universe.roboflow.com/search?q=class:caries) | many | Dozens of caries projects; filter by size/quality. |
| [Kaggle — Dental Cavity Detection Dataset](https://www.kaggle.com/datasets/maazmakhdoom/dental-cavity-detection-dataset) | — | Cavity bounding boxes. |

#### Dental X-rays (panoramic / bitewing)

| Dataset | Size | Notes |
|---|---|---|
| [DENTEX (MICCAI 2023, HuggingFace)](https://huggingface.co/datasets/ibrahimhamamci/DENTEX) | 1,005 labeled + 1,571 unlabeled | Panoramic X-rays, classes: **caries, deep caries, periapical lesion, impacted tooth**. High quality; also has a [GitHub repo](https://github.com/ibrahimethemhamamci/DENTEX). |
| [Kaggle — Dental Disease Panoramic Detection](https://www.kaggle.com/datasets/lokisilvres/dental-disease-panoramic-detection-dataset) | — | Panoramic X-rays with disease boxes incl. caries. |
| [Kaggle — Panoramic Dental Dataset](https://www.kaggle.com/datasets/thunderpede/panoramic-dental-dataset) | — | Caries masks + boxes. |
| [ScienceDirect — 6-class dental detection dataset](https://www.sciencedirect.com/science/article/pii/S2352340924009326) | 232 imgs | Six classes incl. caries; small but clean. |

> Tip: matches your synopsis's stated sources (Kaggle + Roboflow). The **Nature
> 2025 intraoral** set + **DENTEX X-ray** set together cover both input types the
> app supports.

---

## Step 2 — Train

```bash
# nano model, quick baseline
python train.py --data datasets/caries/data.yaml --model yolo11n.pt --epochs 100

# small model on a GPU, more accurate
python train.py --data datasets/caries/data.yaml --model yolo11s.pt \
    --epochs 150 --batch 32 --device 0
```

`train.py` already enables sensible augmentation (HSV jitter, small rotations,
mosaic, mixup) to mimic clinical lighting/angle variation, echoing the CariesYOLO
paper's data-expansion strategy.

Check metrics on the held-out split:

```bash
python evaluate.py --weights runs/detect/cariospectra/weights/best.pt \
    --data datasets/caries/data.yaml
# -> Precision / Recall / mAP@50 / mAP@50-95
```

---

## Step 3 — Deploy into the app

```bash
# as the default model (backend/models/caries.pt)
python deploy_model.py --weights runs/detect/cariospectra/weights/best.pt

# OR under a name, to keep it ALONGSIDE a pretrained model and switch in the app
python deploy_model.py --weights .../best.pt --name caries_custom
```

Restart the backend. `/health` now reports `"model_type": "caries"` and the app
shows real caries detections. Multi-class datasets work too — the backend counts
only caries-like classes as positive (set `CARIES_CLASSES` in the backend `.env`).

### Both a pretrained model AND your own — side by side

Because every `.pt` in `backend/models/` is a selectable model, you can run both:

```bash
# 1. pretrained model (default)
python ../backend/scripts/get_model.py --source roboflow --workspace <ws> ...
#    -> backend/models/caries.pt

# 2. your custom model, kept separately
python deploy_model.py --weights .../best.pt --name caries_custom
#    -> backend/models/caries_custom.pt
```

Restart the backend. The mobile app sends `model=auto`, which picks
`caries` for X-rays and `caries_photo` for clinical photos when both exist.

---

## Increasing accuracy — what actually moves the needle

1. **More & more diverse data.** Combine datasets; include varied lighting,
   angles, devices, and both healthy and decayed teeth. Biggest lever by far.
2. **Class balance.** Caries lesions are small and rarer than "healthy" — the
   built-in mosaic/mixup augmentation helps; consider oversampling caries crops.
3. **Bigger backbone** once data is solid: `yolo11n → yolo11s → yolo11m`.
   (n = fastest/smallest, m = most accurate/heaviest.)
4. **Train longer** with early stopping (`--epochs 200 --patience 30`).
5. **Resolution.** Small lesions benefit from `--imgsz 800` or `960` (needs more
   VRAM). This directly targets the "small-target detection" problem.
6. **Train/inference consistency (CLAHE).** The backend CLAHE-enhances images by
   default. Either train on raw images and set `ENHANCE_CONTRAST=false`, **or**
   run [`preprocess_clahe.py`](preprocess_clahe.py) over your dataset and keep it
   on. Mismatched preprocessing quietly hurts accuracy.
7. **Clean labels.** A few hundred well-annotated images beat thousands of noisy
   ones. Fix mislabeled/missed lesions.
8. **Tune confidence** (`CONF_THRESHOLD` in the backend) to trade off
   false positives vs. missed caries for your use case.

---

## Colab / Kaggle (free GPU)

Minimal notebook cell:

```python
!pip install ultralytics roboflow
from roboflow import Roboflow
rf = Roboflow(api_key="YOUR_KEY")
ds = rf.workspace("<ws>").project("<proj>").version(<n>).download("yolov11")

from ultralytics import YOLO
model = YOLO("yolo11s.pt")
model.train(data=f"{ds.location}/data.yaml", epochs=150, imgsz=640, batch=32)
# download runs/detect/train/weights/best.pt, then: deploy_model.py --weights best.pt
```
