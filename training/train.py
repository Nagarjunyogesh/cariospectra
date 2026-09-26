"""Train a CarioSpectra caries-detection model on your own dataset.

Fine-tunes a YOLO model (Ultralytics). The produced weights (`best.pt`) load
straight into the backend — no code changes needed.

Examples
--------
Fine-tune YOLO11-nano for 100 epochs on a Roboflow/YOLO-format dataset:

    python train.py --data datasets/caries/data.yaml --model yolo11n.pt --epochs 100

Bigger, more accurate model on a GPU:

    python train.py --data datasets/caries/data.yaml --model yolo11s.pt \
        --epochs 150 --batch 32 --device 0

Apple Silicon (M-series) GPU:

    python train.py --data datasets/caries/data.yaml --device mps

After training, deploy the weights into the backend:

    python deploy_model.py --weights runs/detect/cariospectra/weights/best.pt
"""
from __future__ import annotations

import argparse
from pathlib import Path

from ultralytics import YOLO


def main() -> None:
    ap = argparse.ArgumentParser(description="Train a caries YOLO model.")
    ap.add_argument("--data", default="datasets/caries/data.yaml",
                    help="Path to the dataset's data.yaml")
    ap.add_argument("--model", default="yolo11n.pt",
                    help="Base weights to fine-tune: yolo11n/s/m.pt or yolov8n/s/m.pt")
    ap.add_argument("--epochs", type=int, default=100)
    ap.add_argument("--imgsz", type=int, default=640)
    ap.add_argument("--batch", type=int, default=16)
    ap.add_argument("--name", default="cariospectra")
    ap.add_argument("--device", default=None,
                    help="GPU index e.g. 0, or 'cpu', or 'mps' (Apple Silicon)")
    ap.add_argument("--patience", type=int, default=25,
                    help="Early-stop patience (epochs without improvement)")
    ap.add_argument("--cache", action="store_true",
                    help="Cache images in RAM for much faster epochs (needs spare RAM)")
    ap.add_argument("--resume", action="store_true")
    args = ap.parse_args()

    data_path = Path(args.data)
    if not data_path.exists():
        raise SystemExit(
            f"data.yaml not found at {data_path}. Download a dataset first "
            "(see README.md / download_roboflow.py) or fix the --data path."
        )

    model = YOLO(args.model)

    # Augmentation roughly mirrors the clinical-variation strategy in the
    # CariesYOLO paper (illumination, small rotations/scales, mosaic).
    model.train(
        data=str(data_path),
        epochs=args.epochs,
        imgsz=args.imgsz,
        batch=args.batch,
        name=args.name,
        device=args.device,
        patience=args.patience,
        resume=args.resume,
        cache=args.cache,
        # Augmentations
        hsv_h=0.015,
        hsv_s=0.7,
        hsv_v=0.4,
        degrees=5.0,
        translate=0.1,
        scale=0.5,
        fliplr=0.5,
        mosaic=1.0,
        mixup=0.1,
    )

    save_dir = Path(model.trainer.save_dir)
    best = save_dir / "weights" / "best.pt"
    print("\n" + "=" * 60)
    print(f"Training complete. Best weights:\n  {best}")
    print("\nEvaluate:")
    print(f"  python evaluate.py --weights {best} --data {data_path}")
    print("\nDeploy to the backend:")
    print(f"  python deploy_model.py --weights {best}")
    print("=" * 60)


if __name__ == "__main__":
    main()
