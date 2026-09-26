# CarioSpectra Mobile (Expo / React Native)

The phone app: capture or pick a dental image, send it to the backend, and see
caries detections drawn as bounding boxes with confidence scores.

## Screens

| Screen        | What it does                                                       |
|---------------|-------------------------------------------------------------------|
| Sign in / up  | Local email+password account (no cloud)                           |
| Profile setup | Patient details captured once after signup                        |
| Home          | Three inputs — **Live Scan**, **Photo Library**, **Import X-ray**  |
| Camera        | Live capture with a framing guide (`expo-camera`)                  |
| Result        | Annotated image + verdict + precautions/next-steps + PDF report    |
| Profile       | View/edit patient details, sign out                               |

## Accounts, profile & reports (all on-device)

- **Auth is fully local** — accounts live in an on-device SQLite database
  (`expo-sqlite`); passwords are hashed (SHA-256 + salt, `expo-crypto`). Nothing
  is sent to a server. Session persists between launches.
- **Patient profile** is collected once after signup (name, DOB, sex, phone, and
  dental risk factors) and used to personalize reports. Edit it anytime from the
  profile screen.
- **Downloadable report** — after a scan, tap *Download report (PDF)*. A PDF
  (`expo-print`) is generated with the patient details, the scanned image with
  detection boxes, verdict, precautions, and recommended next steps, then opened
  in the share/save sheet (`expo-sharing`). Data layer: [`src/db/database.js`](src/db/database.js);
  report: [`src/report/`](src/report).

## Setup

```bash
cd mobile
npm install
```

### Point the app at your backend
Copy [`.env.example`](.env.example) to `.env` and set `EXPO_PUBLIC_API_BASE_URL`:

- Same Wi‑Fi → `http://<YOUR_COMPUTER_LAN_IP>:8000`
- **ngrok** → `https://xxxx.ngrok-free.app` (see below)
- iOS simulator → `http://localhost:8000`
- Android emulator → `http://10.0.2.2:8000`

Restart Expo after changing `.env` (`npx expo start -c`).

### Using ngrok (phone anywhere with internet)

1. Install ngrok: https://ngrok.com/download — sign up and add your authtoken.
2. Start the backend as usual on port 8000 (`--host 0.0.0.0`).
3. In another terminal:

```bash
ngrok http 8000
```

4. Copy the **https** Forwarding URL (e.g. `https://abc123.ngrok-free.app`).
5. Put it in `mobile/.env`:

```env
EXPO_PUBLIC_API_BASE_URL=https://abc123.ngrok-free.app
```

6. Restart Expo (`npx expo start -c`) and open the app. Home should show **Backend online**.

Free ngrok URLs change every time you restart ngrok — update `.env` when that happens.

### Run

```bash
npx expo start
```

Scan the QR code with **Expo Go** (Android) or the Camera app (iOS), or press
`i` / `a` for a simulator/emulator.

## How results are drawn

The backend returns each box in **normalized** coordinates (`box_norm`, 0..1).
[`AnnotatedImage`](src/components/AnnotatedImage.js) multiplies them by the
displayed image size and overlays `react-native-svg` rectangles, so boxes line
up no matter how the image is scaled.

## Notes

- Every scan sends `model=auto` — the backend picks X-ray vs photo weights.
- If the home screen shows **"Backend offline"**, the app can't reach
  `API_BASE_URL` — check the IP, the port, and that the backend is running.
- If results say **"generic fallback"**, the backend has no caries weights yet;
  see [`../backend/README.md`](../backend/README.md#getting-a-caries-model).
- Camera capture needs a real device or a simulator with a (virtual) camera;
  the **Photo Library** / **Import X-ray** paths work everywhere.
