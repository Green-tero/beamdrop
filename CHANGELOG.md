# Changelog

## [0.3.3] - 2026-12-18

### Added
- **Mobile multi-file batch transfers (`mobile/src/App.tsx`):** Enabled `multiple: true` in `DocumentPicker.getDocumentAsync` and dispatched concurrent `sendFile` streams for all selected files.
- **Mobile light/dark theme switcher (`mobile/src/themeContext.tsx`, `mobile/src/components/Header.tsx`):** Added `ThemeProvider` and `useTheme()` persisted in `AsyncStorage` (`beamdrop_theme`) matching Web's warm paper light (`#ece5d5`) and deep ink dark (`#121211`) palettes.
- **Electron dynamic title-bar theme sync (`desktop/src/preload.ts`, `desktop/src/main.ts`):** Added `beamdropDesktop.setTheme()` IPC channel updating `BrowserWindow` background and Windows `titleBarOverlay` colors when switching themes.

### Fixed
- **Mobile temporary cache cleanup (`mobile/src/webrtc/TransferEngine.ts`):** Cleaned up `DocumentPicker` cache copies inside `finally` after `handle?.close()` so large mobile sends do not leave stale temporary files behind.

## [0.3.2] - 2026-11-29

### Changed
- **Visual design refresh:** Adopted warm parchment-and-ink theme (`#ece5d5` / `#f8f4ea` light default + `#121211` / `#1b1a18` dark toggle, `#161513` 1.5px outlines, vermilion `#ff5a1f` active accent, `#168a4a` LAN verification), animated dashed radar beam linking to the active peer, square peer tiles on the orbital stage, editorial ledger rows, and synced tokens across Web, Mobile (`mobile/src/theme.ts`), Electron (`desktop/src/main.ts`), `<BeamDropLogo />`, and `BRAND.md`.
- **Multi-file batch transfers:** Added `multiple` file selection and multi-file drag-and-drop loops across `PeerCard`, `QuickBeamPanel`, and global drop targets so several files stream concurrently in one drop.

### Fixed
- **Mobile Expo config (`mobile/app.json`):** Restored `"plugins": ["react-native-webrtc"]` for native prebuilds.
- **Mobile file open error handling (`mobile/src/webrtc/TransferEngine.ts`):** Moved `new File`, size lookup, and `sourceFile.open()` inside `try ... finally` (`handle?.close()`) so file access errors surface cleanly on the transfer card.
- **Mobile concurrent signaling waiters (`mobile/src/webrtc/PeerSession.ts`):** Replaced single `onsignalingstatechange` handler assignment with queued `stableWaiters` rejected on `close()`.
- **Mobile RTL metadata isolation (`mobile/src/components/SelfFooter.tsx`, `mobile/src/components/Header.tsx`):** Added `writingDirection: 'ltr'` to OS, browser, and room code labels inside RTL layouts.
- **Electron packaging (`desktop/electron-builder.yml`):** Moved `server/dist`, `client/dist`, and `assets/logo.png` into `extraResources` so packaged builds resolve external resources cleanly from `process.resourcesPath`.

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
