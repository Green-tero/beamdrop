# Changelog

## [0.3.0] - 2026-11-27

### Added
- **Windows Desktop app (`desktop/`):** Electron workspace with frameless Windows `titleBarOverlay`, system tray background mode, embedded Node signaling server, and LAN IP auto-detection for mobile QR pairing.
- **Native Mobile companion (`mobile/`):** Expo + React Native workspace using `react-native-webrtc`, streaming binary file I/O via `expo-file-system/next`, orbital radar, circular transfer progress ring, session activity view, and QR room pairing.
- **Modular WebRTC architecture (`client/src/webrtc/`):** Split into `protocol.ts`, `PeerSession.ts` (Polite Peer glare rollback, DTLS fingerprint code verification, `Direct LAN` / `Relay` path detection, backpressure abort handling), `TransferEngine.ts` (concurrent `transferId`-scoped transfers), and `storage.ts` (OPFS & File System Access API streaming writes).
- **Room pairing & QR tickets:** Cross-network 6-character `?room=CODE` support paired with scannable SVG QR tickets across web, desktop, and mobile.
- **Theme system & brand tokens (`BRAND.md`):** Matte neutral carbon default (`Atelier Carbon`) + burnt terracotta signal accent (`#e86a38`) with a switchable light theme (`Limestone Paper`), unified `<BeamDropLogo />`, and shared `assets/logo.png` / `assets/logo.svg`.
- **Automated verification:** Added Vitest unit tests (`server/src/__tests__/rooms.test.ts`, `client/src/webrtc/__tests__/protocol.test.ts`) and Playwright E2E verification + screenshot generator (`scripts/e2e-verify.mjs`).

### Security & Hardening
- Scoped WebSocket signaling to `/ws` with `maxPayload: 64 * 1024`, schema validation, room code regex enforcement, and per-connection rate limiting (`server/src/utils/validation.ts`).
- Guarded `forwardSignal()` so signaling frames cannot cross room boundaries (`server/src/rooms.ts`).
- Gated `x-forwarded-for` behind `TRUST_PROXY=true` and rejected connections with empty socket IPs in production.
- Added `GET /api/ice-servers` with optional environment-backed TURN credentials (`TURN_URL`, `TURN_USERNAME`, `TURN_CREDENTIAL`).

### Changed
- Redesigned web dashboard into a sidebar workspace (`Nearby Radar`, `Transfers`, `Pair & QR`) with an interactive Bento Quick Beam panel and circular transfer ring.
- Fixed bidirectional cancellation propagation, double-finalization guards, and `ensureDataChannel` signaling state races.
- Updated `README.md` and `README.fa.md` to cover all four workspaces and testing workflows.

## [0.2.0]

### Added
- Bilingual English / Persian (`en` / `fa`) UI with automatic `dir="rtl"` / `dir="ltr"` layout switching and subtle Web Audio completion chimes.
- Rewritten English and Persian READMEs with Node.js 20/22/26 compatibility notes.

## [0.1.0]

### Added
- Initial release with Express + `ws` signaling server, React + Vite WebRTC 64KB chunked transfers, clipboard sharing, and Docker setup.
