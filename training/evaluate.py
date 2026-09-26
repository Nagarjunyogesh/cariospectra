"""Evaluate trained caries weights on the validation/test split.

Prints precision, recall, mAP@50 and mAP@50-95 — the same metrics reported in
the CariesYOLO paper, so you can compare.

    python evaluate.py --weights runs/detect/cariospectra/weights/best.pt \
        --data datasets/caries/data.yaml
"""
from __future__ import annotations

import argparse

from ultralytics import YOLO


def main() -> None:
    ap = argparse.ArgumentParser(description="Evaluate a caries YOLO model.")
    ap.add_argument("--weights", required=True)
    ap.add_argument("--data", default="datasets/caries/data.yaml")
    ap.add_argument("--split", default="val", choices=["val", "test"])
    ap.add_argument("--imgsz", type=int, default=640)
    args = ap.parse_args()

    model = YOLO(args.weights)
    metrics = model.val(data=args.data, split=args.split, imgsz=args.imgsz)

    box = metrics.box
    print("\n" + "=" * 44)
    print(f"  Precision   : {box.mp:.3f}")
    print(f"  Recall      : {box.mr:.3f}")
    print(f"  mAP@50      : {box.map50:.3f}")
    print(f"  mAP@50-95   : {box.map:.3f}")
    print("=" * 44)


if __name__ == "__main__":
    main()
