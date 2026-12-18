# BeamDrop

[English](README.md) · [فارسی](README.fa.md)

A no-nonsense local peer-to-peer file and text sharing tool running across desktop, web, and mobile. No accounts, no cloud uploads, no middleman storage.

Built with WebRTC data channels for direct device-to-device transfers and a minimal Node.js WebSocket signaling server to help devices find each other on the same network—or across networks via a 6-character room code.

![BeamDrop Screenshot](client/public/preview.png)

---

## Why I Built This

I switch between Linux, Windows, macOS, and an Android phone daily. AirDrop is great if you live entirely inside Apple's walled garden, but the moment you want to push a 1.5GB screen capture from a Windows desktop to an iPad or pull logs from a Linux server to an Android phone, your options get annoying fast:

- Messaging apps compress files or cap sizes.
- Cloud drives (Google Drive, Dropbox) waste upstream internet bandwidth uploading files only to download them right back down to a device sitting two feet away.
- Local Samba / SMB shares take configuration and often fail behind guest Wi-Fi isolation.

BeamDrop was born out of that frustration. Open it on two devices on the same Wi-Fi (or share a `?room=CODE` link), drop the file, and it streams straight across your router at whatever throughput your network can handle.

---

## Features

- **Direct P2P transfers:** Files and clipboard snippets travel directly over DTLS-encrypted WebRTC data channels (`RTCDataChannel`).
- **Streaming disk writes (no RAM OOM):** Incoming transfers stream directly to disk via the File System Access API (`showSaveFilePicker`) or Origin Private File System (OPFS) so multi-gigabyte files keep browser memory flat.
- **64KB framed chunking with backpressure:** Files are sliced into 64KB binary frames (`transferId`, `chunkIndex`, `offset`, payload) and throttled against `bufferedAmountLowThreshold` (512KB ceiling).
- **Orbital radar, Quick Beam dropzone & QR pairing:** Spatial device discovery with an animated active link, multi-file batch transfers, session transfer ledger, and scannable `?room=CODE` QR tickets to pair phones across networks or VPNs.
- **Polite Peer glare handling & DTLS verification:** Resolves simultaneous WebRTC offer collisions cleanly and displays connection path (`Direct LAN` / `Relay`) plus a 4-character DTLS security fingerprint code.
- **Windows desktop app (`desktop/`):** Electron shell with an embedded local signaling server, theme-synced Windows `titleBarOverlay`, system tray minimize-to-background, and automatic LAN URL detection for instant phone QR pairing.
- **Native mobile companion (`mobile/`):** Expo + React Native app using `react-native-webrtc` with multi-file batch transfers, streaming disk I/O, automatic temporary cache cleanup, and light/dark theme switching.
- **Bilingual UI (English & فارسی) & Light/Dark themes:** Automatic `dir="rtl"` / `dir="ltr"` switching plus warm parchment light and deep ink dark themes across web, desktop, and mobile.
- **Subtle audio chimes:** Native Web Audio API synthesized chimes on completion and incoming messages (zero audio assets).

---

## How It Works Under the Hood

### 1. Peer Discovery & Signaling (`/ws`)
```text
[ Device A ]                                     [ Device B ]
     │                                                │
     ├─── Connect /ws ────────► [ Signaling ] ◄───────┤
     │    (IP hash or ?room=)   [  Server   ]         │
     │                                                │
     ├─── WebRTC Offer ───────► Room-scoped ─────────►│
     │◄── WebRTC Answer ◄────── Forwarded ────────────┤
     │                                                │
     ├─── ICE Candidates ─────► Room-scoped ─────────►│
     │                                                │
     ▼                                                ▼
     ════════════ Direct Encrypted DataChannel ════════
               (Binary 64KB Frames / JSON Control)
```

1. Clients connect to `/ws` (optionally with `?room=CODE`, validated against `/^[a-zA-Z0-9_-]{4,24}$/`).
2. By default, the server hashes `req.socket.remoteAddress` (only trusting `x-forwarded-for` when `TRUST_PROXY=true`). Empty IPs are rejected in production.
3. Signaling frames are strictly scoped—the server verifies `sender.room === target.room` before forwarding any offer, answer, or ICE candidate.
4. `GET /api/ice-servers` supplies STUN servers plus optional TURN credentials when `TURN_URL`, `TURN_USERNAME`, and `TURN_CREDENTIAL` are set.

### 2. Framed Chunking & Streaming Disk Writes
WebRTC data channels run over SCTP. Pushing large files directly to `send()` overflows the browser's SCTP queue, and collecting chunks in an array crashes tabs on multi-gigabyte transfers.

BeamDrop avoids both:
1. **Sender:** Slices files with `file.slice()` into **64KB chunks**, prefixes a compact binary header (`version`, `transferId`, `chunkIndex`, `Float64` byte `offset`), and awaits `bufferedamountlow` (rejecting immediately if the channel drops) whenever `bufferedAmount > 512KB`.
2. **Receiver:** Parses incoming frames, queues sequential disk writes directly into OPFS (`navigator.storage.getDirectory()`) or File System Access (`FileSystemWritableFileStream`), sends a `file-ack` when flushed, and triggers the browser download from the disk-backed file handle.

---

## Tech Stack & Compatibility

- **Backend:** Node.js, Express, `ws` (`maxPayload: 64KB`, per-connection rate limiting), TypeScript.
- **Web Frontend:** React 18, Vite, TypeScript, Tailwind CSS, `uqr`, Lucide icons.
- **Desktop App:** Electron (`titleBarOverlay`, system tray, embedded Node signaling server), TypeScript.
- **Mobile App:** Expo (SDK 52), React Native, `react-native-webrtc`, `expo-file-system`, `expo-document-picker`, `expo-clipboard`, `expo-sharing`, `uqr`.
- **Node.js Compatibility:** Tested on Node.js **v20.x**, **v22.x**, and **v26.x**.

---

## Getting Started

### Prerequisites

- Node.js 20, 22, or 26+
- npm 9+

### 1. Clone & Install

```bash
git clone https://github.com/Green-tero/beamdrop.git
cd beamdrop
npm install
```

### 2. Run Web App in Development

Open two terminal tabs:

**Terminal 1 (Signaling server):**
```bash
cd server
npm run dev
```
Starts on `http://localhost:3000` (WebSocket on `/ws`).

**Terminal 2 (Web client):**
```bash
cd client
npm run dev
```
Starts on `http://localhost:5173` (proxies `/ws` and `/api` to port `3000`).

### 3. Run Mobile App (`mobile/`)

Because `react-native-webrtc` includes native WebRTC bindings, run it via an Expo development build rather than Expo Go:

```bash
cd mobile

# Verify TypeScript types
npm run typecheck

# Generate native Android/iOS projects and run on a device or emulator
npx expo prebuild
npx expo run:android
# or
npx expo run:ios
```

In the mobile app's **Pair & QR** tab (or connection modal), set the Signaling Server URL to your machine's LAN IP (e.g., `http://192.168.1.20:3000`).

### 4. Run Windows Desktop App (`desktop/`)

Build the server and web client first, then launch or package the Electron shell:

```bash
npm run build
npm run dev --workspace=desktop

# Optional: build Windows installer / portable binary into release/
npm run pack:win --workspace=desktop
```

The desktop app embeds the Node.js signaling server on port `3000`, exposes the machine's LAN IP in the **Pair & QR** tab so phones can scan the QR ticket directly, and minimizes cleanly to the system tray.

---

## Environment Variables (Server)

| Variable | Default | Description |
| :--- | :--- | :--- |
| `PORT` | `3000` | HTTP and WebSocket port |
| `HOST` | `0.0.0.0` | Bind address |
| `TRUST_PROXY` | `false` | Set to `true` behind Nginx/Caddy/Cloudflare to use `x-forwarded-for` |
| `TURN_URL` | — | Optional TURN relay URL (e.g. `turn:turn.example.com:3478`) |
| `TURN_USERNAME` | — | Optional TURN username |
| `TURN_CREDENTIAL` | — | Optional TURN credential |

---

## Running with Docker

```bash
docker compose up -d --build
```

Then visit `http://localhost:3000`.

---

## Testing & Verification

```bash
# Build all workspaces (server, client, desktop, mobile)
npm run build

# Verify mobile TypeScript types explicitly
npm run typecheck --workspace=mobile

# Run Vitest unit tests (server room isolation & client binary protocol)
npm test

# Run Playwright end-to-end verification (discovery, rename, text, 3MB transfer, cancel)
npm run test:e2e
```

---

## Project Structure

```text
beamdrop/
├── assets/                  # Shared logo mark (logo.png, logo.svg)
├── client/
│   ├── public/              # Preview screenshots (preview.png, preview-fa.png)
│   └── src/
│       ├── components/      # Orbital radar, Quick Beam card, QR pairing, modals
│       ├── hooks/           # useSignaling, useWebRTC
│       ├── i18n/            # English & Persian translations + RTL context
│       ├── utils/           # Synthesized Web Audio feedback
│       └── webrtc/          # protocol.ts, PeerSession.ts, TransferEngine.ts, storage.ts
├── desktop/
│   └── src/                 # Electron main process, tray, embedded LAN server & preload
├── mobile/
│   └── src/
│       ├── components/      # Native orbital radar, circular transfer ring, QR card
│       ├── hooks/           # Mobile signaling & WebRTC hooks
│       ├── i18n/            # English & Persian AsyncStorage translations
│       └── webrtc/          # Wire-compatible react-native-webrtc session & streaming I/O
├── server/
│   └── src/
│       ├── __tests__/       # Vitest room isolation & signaling security tests
│       ├── utils/           # Name generator, UA parser, validation & rate limiter
│       ├── app.ts           # Express, /api/ice-servers, /ws server
│       ├── index.ts         # Server entrypoint
│       └── rooms.ts         # Room grouping & cross-room signal guard
├── scripts/
│   └── e2e-verify.mjs       # Playwright WebRTC E2E verification & screenshot tool
├── BRAND.md                 # Visual tokens & logo usage guidelines
├── docker-compose.yml
├── Dockerfile
└── package.json
```

---

## License

Distributed under the [MIT License](LICENSE).
