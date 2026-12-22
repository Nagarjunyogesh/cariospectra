# CarioSpectra — Windows setup (from scratch)

Complete guide to run this project on a **Windows PC** when nothing is installed yet.
You will run:

1. A **Python backend** (YOLO inference API) on the Windows machine  
2. An **Expo mobile app** on your **Android/iPhone**, talking to that backend over Wi‑Fi  

> This is not a native Windows desktop UI. The “Windows application” here means
> developing and hosting the project on Windows, then using the phone app.

---

## 0. What you need before starting

### Hardware

| Item | Requirement |
|------|-------------|
| Windows PC | Windows 10 or 11, 64-bit |
| RAM | 8 GB minimum (16 GB recommended — YOLO uses memory) |
| Disk | ~5–10 GB free (Node modules + Python packages + model weights) |
| Phone | Android or iPhone on the **same Wi‑Fi** as the PC |
| Network | Private/home Wi‑Fi (guest networks often block device-to-device traffic) |

### Accounts / IDs (optional vs required)

| Item | Required? | Why |
|------|-----------|-----|
| GitHub / Git access to this repo | **Yes** | To get the source code |
| Roboflow account + API key | Optional | Only if you download pretrained weights from Roboflow Universe |
| CUDA / NVIDIA GPU | No | CPU inference works; GPU is optional and faster |

### Software you will install on Windows

| Tool | Version | Purpose |
|------|---------|---------|
| **Git** | Latest | Clone / pull the repository |
| **Python** | **3.11.x** (64-bit) | Backend API + YOLO |
| **Node.js** | **20 LTS** or **22 LTS** (64-bit) | Expo / React Native mobile tooling |
| **npm** | Comes with Node.js | Install mobile dependencies |
| **Windows Terminal** or PowerShell | Built-in | Run commands |
| **ADB (Android platform-tools)** | Optional | Only if Play Store Expo Go is too old for SDK 57 |

---

## 1. Install Git

1. Download: https://git-scm.com/download/win  
2. Run the installer (defaults are fine).  
3. Open **PowerShell** and verify:

```powershell
git --version
```

---

## 2. Install Python 3.11

1. Download **Python 3.11** (Windows 64-bit): https://www.python.org/downloads/release/python-3119/  
   (Any 3.11.x installer is fine.)
2. Run the installer and **check**:
   - ✅ **Add python.exe to PATH**
   - ✅ **Install pip**
3. Close and reopen PowerShell, then verify:

```powershell
python --version
pip --version
```

You should see something like `Python 3.11.x`.

> If `python` is not found, try `py -3.11 --version` (Windows Python launcher).

---

## 3. Install Node.js (includes npm)

1. Download **Node.js LTS** (20 or 22): https://nodejs.org/  
2. Run the installer (defaults are fine; include npm).  
3. Reopen PowerShell and verify:

```powershell
node --version
npm --version
```

---

## 4. Get the project code

Open PowerShell and choose a folder, for example:

```powershell
cd $HOME\Documents
git clone <YOUR_REPO_URL> ml-app
cd ml-app
```

If you already have a ZIP of the project, extract it and `cd` into that folder.
The project root should contain:

```text
ml-app\
  backend\
  mobile\
  training\
  README.md
```

---

## 5. Set up the backend (FastAPI + YOLO)

### 5.1 Create a virtual environment

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

If PowerShell blocks the activate script:

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
.\.venv\Scripts\Activate.ps1
```

Your prompt should show `(.venv)`.

### 5.2 Install Python dependencies

```powershell
python -m pip install --upgrade pip
pip install -r requirements.txt
```

This installs FastAPI, Uvicorn, Ultralytics (YOLO), OpenCV, etc.  
First install can take several minutes.

### 5.3 Add caries model weights (recommended)

Put YOLO `.pt` files in:

```text
backend\models\
```

Typical files for this project:

| File | Used for |
|------|----------|
| `models\caries.pt` | Dental **X-rays** (default) |
| `models\caries_photo.pt` | Normal tooth **photos** / live camera |
| `yolov8n.pt` (auto) | **Generic** demo fallback if no custom weights |

If `models\` is empty, the API still starts using a **generic** COCO model (`yolov8n.pt`, downloaded automatically). The app works end-to-end, but results are **not** real caries detection.

Copy weights from another machine, train them (see `training\`), or fetch via `backend\scripts\get_model.py` (needs a Roboflow key for Roboflow source).

### 5.4 Optional environment config

Defaults work without a `.env` file.  
If you want to customize thresholds, copy:

```powershell
copy .env.example .env
```

**Important:** this project reads env vars via `os.getenv` only. A `.env` file is **not auto-loaded**. Either:

- Set variables in the same PowerShell session before starting uvicorn, e.g.:

```powershell
$env:CONF_THRESHOLD = "0.25"
$env:ENHANCE_CONTRAST = "true"
```

- Or rely on the built-in defaults (recommended for first run).

### 5.5 Allow the phone to reach the PC (Windows Firewall)

When Windows Firewall prompts on first listen, click **Allow access** for private networks.

Or allow port **8000** manually:

1. Windows Security → Firewall & network protection → Advanced settings  
2. Inbound Rules → New Rule → Port → TCP **8000** → Allow → Private → Finish  

### 5.6 Find your Windows LAN IP

```powershell
ipconfig
```

Look under your active Wi‑Fi adapter for **IPv4 Address**, e.g. `192.168.0.102`.  
Write this down — the phone app must use it.

### 5.7 Start the backend

Still inside `backend\` with `.venv` activated:

```powershell
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Leave this window open.

**Check on the PC browser:**

- API docs: http://127.0.0.1:8000/docs  
- Health: http://127.0.0.1:8000/health  
- Models: http://127.0.0.1:8000/models  

Also open `http://<YOUR_LAN_IP>:8000/health` on the PC. If that fails, firewall/IP is wrong.

`--host 0.0.0.0` is required so the **phone** can connect (not only localhost).

---

## 6. Set up the mobile app (Expo)

Open a **second** PowerShell window (leave the backend running).

### 6.1 Point the app at your Windows PC

Edit:

```text
mobile\src\config.js
```

Set:

```js
export const API_BASE_URL = 'http://YOUR_LAN_IP:8000';
```

Example:

```js
export const API_BASE_URL = 'http://192.168.0.102:8000';
```

Use the IPv4 from `ipconfig`. Do **not** use `localhost` on a physical phone (`localhost` means the phone itself).

### 6.2 Install JS dependencies and start Expo

```powershell
cd mobile
npm install
npx expo start
```

A QR code appears in the terminal / browser.

If Expo says **“Using development build”**, press **`s`** to switch to **Expo Go**.

---

## 7. Install Expo Go on the phone

### Android

1. Install **Expo Go** from the Play Store.  
2. Phone and PC on the **same Wi‑Fi**.  
3. Open Expo Go → scan the QR code from `npx expo start`.

#### Important: Expo SDK version mismatch

This project uses **Expo SDK 57**. If Play Store Expo Go only supports **SDK 54**, you will see:

> Project is incompatible with this version of Expo Go

**Fix for Android (recommended):** install Expo Go for SDK 57 via APK.

On the Windows PC (with phone connected by USB, USB debugging ON):

```powershell
# Install Android platform-tools if you don't have adb:
# https://developer.android.com/tools/releases/platform-tools

cd mobile
npx expo-go download android 57
adb devices
adb install -r Expo-Go-57.0.2.apk
```

(Exact APK filename may vary slightly; use the file that `expo-go download` prints.)

Enable USB debugging: Settings → About phone → tap Build number 7 times → Developer options → USB debugging.

### iPhone

1. Install **Expo Go** from the App Store.  
2. Scan the QR code with the Camera app (or Expo Go).  

If the App Store Expo Go is older than SDK 57, you may need to wait for store updates or use a development build — Apple does not allow side-loading older/newer Expo Go as freely as Android.

---

## 8. Use the app

1. Home screen should show **Backend online** (green) and available models.  
2. **Live Scan** — camera capture; backend auto-picks X-ray vs photo model (`model=auto`).  
3. **Photo Library** / **Import X-ray** — pick an image; uses the model chip you selected.  
4. Results show boxes + Caries / No Caries verdict.

> Preliminary screening only — not a medical diagnosis.

---

## 9. Quick verification checklist

| Step | Pass when… |
|------|------------|
| Python | `python --version` → 3.11.x |
| Node | `node --version` → 20+ / 22+ |
| Backend starts | http://127.0.0.1:8000/health returns JSON |
| LAN access | http://`<LAN_IP>`:8000/health works on PC |
| Config | `mobile\src\config.js` uses that same LAN IP |
| Expo | QR code shows; mode is **Expo Go** |
| Phone | Same Wi‑Fi; Expo Go opens the project |
| App | Home shows backend online; Live Scan returns a result |

---

## 10. Day-to-day start (after first setup)

**Terminal 1 — backend**

```powershell
cd path\to\ml-app\backend
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

**Terminal 2 — mobile**

```powershell
cd path\to\ml-app\mobile
npx expo start
```

Update `mobile/.env` (`EXPO_PUBLIC_API_BASE_URL`) if your PC’s LAN IP changed,
or use ngrok (see below).

---

## 10b. Optional: expose the backend with ngrok

Use this when the phone is **not** on the same Wi‑Fi, or LAN IP keeps failing.

1. Install ngrok from https://ngrok.com/download and run `ngrok config add-authtoken <TOKEN>`.
2. Keep the backend running: `uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload`
3. New terminal:

```powershell
ngrok http 8000
```

4. Copy the `https://….ngrok-free.app` URL.
5. In `mobile\.env` (create from `.env.example`):

```env
EXPO_PUBLIC_API_BASE_URL=https://YOUR_SUBDOMAIN.ngrok-free.app
```

6. Restart Expo with cache clear: `npx expo start -c`

Phone only needs internet; same Wi‑Fi is no longer required. Free URLs change when ngrok restarts.

## 11. Optional: train your own model (Windows)

Only needed if you want custom weights.

```powershell
cd training
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Then follow `training\README.md` (`download_roboflow.py` → `train.py` → `evaluate.py` → `deploy_model.py`).  
Deployed weights go into `backend\models\`. Restart uvicorn after copying new `.pt` files.

---

## 12. Troubleshooting (Windows)

| Problem | What to try |
|---------|-------------|
| `python` not found | Reinstall Python 3.11 with **Add to PATH**, or use `py -3.11` |
| `Activate.ps1` blocked | `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` |
| `No module named 'app'` | Run uvicorn from inside `backend\`, with venv active |
| Backend online on PC, offline on phone | Wrong IP in `config.js`; firewall blocking 8000; not `--host 0.0.0.0`; different Wi‑Fi / guest network |
| Expo SDK incompatible | Install Expo Go SDK 57 APK (Android) — see §7 |
| `Unsupported FormDataPart` | Project already fixed via `expo/fetch` + `expo-file-system`; pull latest `mobile\src\api.js` and reload |
| Slow first detection | Normal — YOLO loads into memory on first use |
| Generic / demo results | Place real `caries.pt` / `caries_photo.pt` in `backend\models\` |

---

## 13. Architecture reminder

```text
  Phone (Expo Go)                         Windows PC
 ┌────────────────────┐    Wi‑Fi     ┌──────────────────────────┐
 │ Live / Gallery /   │ ──────────► │ FastAPI :8000             │
 │ X-ray image        │   HTTP      │  · auto: xray→caries      │
 │                    │ ◄────────── │  · photo→caries_photo     │
 │ Boxes + verdict    │   JSON      │  · YOLO + OpenCV          │
 └────────────────────┘             └──────────────────────────┘
```

---

## 14. Command cheat sheet

```powershell
# Backend
cd backend
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

# Mobile
cd mobile
npm install
npx expo start

# LAN IP
ipconfig

# Health
curl http://127.0.0.1:8000/health
```

That’s the full path from a blank Windows machine to a working phone + backend setup.
