"""Download a dental-caries dataset from Roboflow Universe in YOLO format.

1. Make a free account at https://roboflow.com and copy your API key.
2. Find a dataset on https://universe.roboflow.com (search "dental caries").
   Open it -> Download Dataset -> the snippet shows workspace / project / version.
3. Run:

    pip install roboflow
    export ROBOFLOW_API_KEY=xxxxxxxx
    python download_roboflow.py --workspace <ws> --project <proj> --version <n>

The dataset (with a ready-to-use data.yaml) lands in ./datasets/<project>.
Pass its data.yaml to train.py.
"""
from __future__ import annotations

import argparse
import os
import sys
from pathlib import Path

DATASETS_DIR = Path(__file__).resolve().parent / "datasets"


def main() -> None:
    ap = argparse.ArgumentParser(description="Download a Roboflow caries dataset.")
    ap.add_argument("--workspace", required=True)
    ap.add_argument("--project", required=True)
    ap.add_argument("--version", type=int, required=True)
    ap.add_argument("--format", default="yolov11",
                    help="Export format: yolov11 (default), yolov8, coco, ...")
    args = ap.parse_args()

    try:
        from roboflow import Roboflow
    except ImportError:
        sys.exit("Install roboflow first:  pip install roboflow")

    api_key = os.getenv("ROBOFLOW_API_KEY")
    if not api_key:
        sys.exit("Set ROBOFLOW_API_KEY (free key at https://roboflow.com).")

    DATASETS_DIR.mkdir(parents=True, exist_ok=True)
    rf = Roboflow(api_key=api_key)
    project = rf.workspace(args.workspace).project(args.project)
    dataset = project.version(args.version).download(
        args.format, location=str(DATASETS_DIR / args.project)
    )
    print(f"\nDataset ready at: {dataset.location}")
    print(f"data.yaml:        {Path(dataset.location) / 'data.yaml'}")
    print(f"\nTrain with:\n  python train.py --data {Path(dataset.location) / 'data.yaml'}")


if __name__ == "__main__":
    main()
