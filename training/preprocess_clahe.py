"""Apply CLAHE contrast enhancement to a folder of images.

WHY: the backend enhances contrast (CLAHE) at inference time by default. For best
accuracy, the model should be trained on images processed the SAME way. Two clean
options:

  A) Train on RAW images  -> set ENHANCE_CONTRAST=false in the backend.
  B) Train on CLAHE images -> keep ENHANCE_CONTRAST=true, and run this script over
     your dataset's images first so training matches inference.

Usage (option B), run per split, editing images in place under a copy:

    python preprocess_clahe.py --src datasets/caries/train/images \
        --dst datasets/caries_clahe/train/images

Copy the label files unchanged (boxes don't move), then point train.py at the
new dataset root.
"""
from __future__ import annotations

import argparse
from pathlib import Path

import cv2

EXTS = {".jpg", ".jpeg", ".png", ".bmp", ".tif", ".tiff"}


def clahe(image):
    lab = cv2.cvtColor(image, cv2.COLOR_BGR2LAB)
    l, a, b = cv2.split(lab)
    l = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8)).apply(l)
    return cv2.cvtColor(cv2.merge((l, a, b)), cv2.COLOR_LAB2BGR)


def main() -> None:
    ap = argparse.ArgumentParser(description="CLAHE-enhance a dataset image folder.")
    ap.add_argument("--src", required=True)
    ap.add_argument("--dst", required=True)
    args = ap.parse_args()

    src, dst = Path(args.src), Path(args.dst)
    dst.mkdir(parents=True, exist_ok=True)
    n = 0
    for p in src.rglob("*"):
        if p.suffix.lower() not in EXTS:
            continue
        img = cv2.imread(str(p))
        if img is None:
            continue
        cv2.imwrite(str(dst / p.name), clahe(img))
        n += 1
    print(f"Enhanced {n} images -> {dst}")


if __name__ == "__main__":
    main()
