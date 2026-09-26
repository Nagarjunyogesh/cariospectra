"""Copy trained weights into the backend so the app uses them.

    # deploy as the X-ray / default model (backend/models/caries.pt)
    python deploy_model.py --weights runs/detect/cariospectra/weights/best.pt

    # deploy a photo-oriented model for auto routing
    # (backend/models/caries_photo.pt)
    python deploy_model.py --weights .../best.pt --name caries_photo

Then restart the backend (uvicorn) to load the new model.
"""
from __future__ import annotations

import argparse
import shutil
from pathlib import Path

MODELS_DIR = Path(__file__).resolve().parent.parent / "backend" / "models"


def main() -> None:
    ap = argparse.ArgumentParser(description="Deploy caries weights to the backend.")
    ap.add_argument("--weights", required=True, help="Path to best.pt")
    ap.add_argument(
        "--name",
        default="caries",
        help="Model name (filename stem). 'caries' is the default model; use a "
        "different name (e.g. caries_custom) to keep multiple models side by side.",
    )
    args = ap.parse_args()

    src = Path(args.weights)
    if not src.exists():
        raise SystemExit(f"Weights not found: {src}")

    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    dest = MODELS_DIR / f"{args.name}.pt"
    shutil.copy(src, dest)
    size_mb = dest.stat().st_size / 1e6
    print(f"Copied {src} -> {dest} ({size_mb:.1f} MB)")
    print(f"Model will appear in the app picker as '{args.name}'.")
    print("Restart the backend to load it:  uvicorn app.main:app --reload")


if __name__ == "__main__":
    main()
