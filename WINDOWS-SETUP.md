# CarioSpectra — Windows Setup & Run Guide

This zip contains the full project **minus** the machine-specific folders that get
rebuilt on each machine (the Python `.venv` and Node `node_modules`). The trained
models are included, so it runs out of the box.

> ⚠️ **This zip contains `backend/.env`, which holds your Groq API key.** Keep the
> zip private — don't upload it publicly. Rotate the key at
> https://console.groq.com/keys if it's ever exposed.

## Prerequisites (install once)
- **Python 3.11** — https://www.python.org/downloads/ (tick "Add Python to PATH")
- **Node.js LTS** (18 or 20) — https://nodejs.org
- **Expo Go** app on your phone (Android Play Store / iOS App Store)
- Your PC and phone must be on the **same Wi-Fi**.

---

## 1) Backend (FastAPI + YOLO)

```bat
cd ml-app\backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

- First install is large (downloads PyTorch) — give it a few minutes.
- Success looks like: `Uvicorn running on http://0.0.0.0:8000` then `Model ready.`
- Test in a browser: http://localhost:8000/health
- The chatbot key and detection settings are already in `backend\.env`.

### Find your PC's LAN IP (needed by the app)
```bat
ipconfig
```
Look for **IPv4 Address** under your Wi-Fi adapter, e.g. `192.168.1.25`.

---

## 2) Mobile app (Expo / React Native)

```bat
cd ml-app\mobile
npm install
```

Edit **`mobile\src\config.js`** and set your PC's LAN IP from above:
```js
export const API_BASE_URL = 'http://192.168.1.25:8000';   // <-- your IPv4
```

Then start it:
```bat
npx expo start
```
Scan the QR code with **Expo Go** (Android) or the Camera app (iOS).

---

## 3) (Optional) Train your own model — needs an NVIDIA GPU
```bat
cd ml-app\training
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python -c "import torch; print('CUDA:', torch.cuda.is_available())"
```
If `CUDA: False`, install the CUDA build:
```bat
pip install torch torchvision --index-url https://download.pytorch.org/whl/cu121
```
See `training\README.md` for the full workflow.

---

## Troubleshooting
- **App shows "Backend offline" / analysis fails:** the `API_BASE_URL` IP is wrong,
  the PC firewall is blocking port 8000, or the phone isn't on the same Wi-Fi.
  (Allow Python through the Windows Firewall when prompted the first time.)
- **`uvicorn` not found:** the venv isn't activated — run `.venv\Scripts\activate`
  first (you should see `(.venv)` in the prompt).
- **Models:** `backend\models\caries.pt` (X-ray) and `caries_photo.pt` (photo) are
  included. `auto` routing picks between them per image.
