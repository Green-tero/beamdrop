# BeamDrop — Brand & Design Tokens

> **Version:** 1.1  
> **Category:** Open-Source Local P2P File & Text Transfer Utility  
> **Logo Asset:** [`assets/logo.png`](assets/logo.png) (`1254x1254` RGBA network emblem) · [`assets/logo.svg`](assets/logo.svg) (`32x32` vector mark)

---

## 1. Visual Direction

BeamDrop is a local network utility built for people moving files and snippets across phones, laptops, and workstations without cloud accounts. Rather than blue-tinted developer neon tropes, the interface uses matte neutral carbon surfaces (`#0e0e0f` dark / `#f4f2ec` limestone light), high-contrast bone/obsidian action pills, and a restrained burnt terracotta signal accent (`#e86a38`).

### Design Principles

- **Immediate legibility:** Active peers, transport route (`Direct LAN` vs. `Relay`), and byte counters are scannable at a glance.
- **Hairline neutral structure:** Surfaces rely on `1px` neutral borders (`#27272a` dark, `#dedbd3` light) and clear luminance steps rather than blur halos or glowing blobs.
- **Restrained signal color:** High-contrast solid primary buttons (`#f4f2ed` chalk on dark, `#141413` ink on light), paired with one burnt terracotta signal accent (`#e86a38`) for active orbital hubs and transfer progress rings, plus semantic transport status (`#34d399` verified LAN, `#f59e0b` relay/pending, `#f87171` error).
- **Stable metrics:** All byte counters, throughput speeds, and progress percentages use `tabular-nums` so numbers never jitter mid-transfer.
- **Bidirectional correctness:** English (`LTR`) and Persian (`RTL`) share one layout system while keeping technical tokens (`dir="ltr"`) isolated.

---

## 2. Color Tokens

### Surfaces & Ink (Dark Default — Atelier Carbon)

| Token | Hex / Value | Role |
| :--- | :--- | :--- |
| `--bg-canvas` | `#0e0e0f` | Root viewport background |
| `--bg-elevated` | `#141416` | Sidebar rail, header bar, modal panels |
| `--bg-card` | `#19191c` | Peer cards, stats, Bento tiles |
| `--bg-card-hover` | `#212125` | Hover / active peer card surface |
| `--bg-inset` | `#111113` | Radar arena, dropzone well, code inputs |
| `--border-line` | `#27272a` | `1px` structural borders and dividers |
| `--border-line-strong` | `#3a3a40` | Dashed dropzones and hovered card outlines |
| `--text-ink` | `#f4f2ed` | Primary headings, peer aliases, filenames |
| `--text-ink-muted` | `#a19e98` | OS/browser metadata, labels |
| `--text-ink-subtle` | `#706d68` | Character counters, faint captions |

### Light Theme — Limestone Paper (`[data-theme='light']`)

| Token | Hex | Role |
| :--- | :--- | :--- |
| `--bg-canvas` | `#f4f2ec` | Warm paper viewport background |
| `--bg-elevated` | `#ffffff` | Sidebar, header, primary card elevation |
| `--bg-card` | `#ffffff` | Interactive cards and panels |
| `--bg-inset` | `#eceae3` | Recessed radar well and text inputs |
| `--border-line` | `#dedbd3` | Hairline borders |
| `--text-ink` | `#141413` | Editorial carbon ink |

### Actions & Transport Status

| Token | Hex (Dark / Light) | Role |
| :--- | :--- | :--- |
| `--cta-bg` | `#f4f2ed` / `#141413` | Solid primary buttons (`Send File`, `Browse files`) |
| `--cta-ink` | `#0e0e0f` / `#ffffff` | Primary CTA foreground text |
| `--accent` | `#e86a38` / `#d65322` | Active radar pulse, progress ring stroke, active nav highlight |
| `--accent-ink` | `#f28b61` / `#c24618` | High-contrast terracotta labels, transfer speed, room code |
| `status.lan` | `#34d399` | Direct local LAN verified (`Direct LAN`) |
| `status.relay` | `#f59e0b` | Relayed connection (`Relay`) or connecting state |
| `status.error` | `#f87171` | Handshake error, cancelled/aborted transfer |

---

## 3. Typography & Bilingual Rules

### Font Stacks

```css
--font-sans: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
--font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
--font-persian: "Vazirmatn", "Sahel", system-ui, -apple-system, "Segoe UI", Tahoma, sans-serif;
```

### Scale & Tabular Metrics

| Role | Family | Size | Weight | Line Height | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| App Title | `--font-sans` | `17px` | `600` | `1.3` | `-0.015em` tracking |
| Section Label | `--font-sans` | `13px` | `600` | `1.4` | — |
| Peer Name / Body | `--font-sans` | `14px` / `13px` | `600` / `500` | `1.5` | — |
| Speed / Byte Counters | `--font-mono` | `12px` | `500` | `1.4` | `font-variant-numeric: tabular-nums` |
| DTLS / Room Code | `--font-mono` | `11px` | `500` | `1.4` | `0.02em` tracking |
| Persian Copy | `--font-persian` | `13px` | `400` / `500` | `1.7` | Extra vertical clearance for glyphs |

### Directional Isolation

Inside Persian (`dir="rtl"`) views, technical identifiers (filenames, byte ratios, transfer speeds, `os · browser` strings, room codes, DTLS codes, and pasted code snippets) must declare `dir="ltr"` (and `writingDirection: 'ltr'` on React Native) so slashes, dots, and units never reorder.

---

## 4. Logo & Iconography

### Brand Mark

The vector mark adapts the geometry of [`assets/logo.png`](assets/logo.png) (two faceted peer nodes split by a directional beam inside two open concentric orbital arcs) to the in-app Atelier Carbon palette:

- **ViewBox:** `0 0 32 32` integer grid
- **Stroke:** uniform `2px` stroke width, rounded caps (`stroke-linecap="round"`)
- **In-App Palette:** `#e86a38` outer arc & beam + `#f4f2ed` inner arc & faceted nodes on `#141416`

```xml
<svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="32" height="32" rx="8" fill="#141416" />
  <path d="M5.5 23.5A13 13 0 1 1 22.5 27.2" stroke="#e86a38" stroke-width="2" stroke-linecap="round" />
  <path d="M7.6 19.8A9.5 9.5 0 1 1 24.4 19.8" stroke="#f4f2ed" stroke-width="2" stroke-linecap="round" />
  <path d="M11.5 10.8L15.2 8.5L20 11.4L19.2 14.6L15 16.8L11.5 14.2Z" fill="#f4f2ed" />
  <path d="M7 25L20.5 16.5L17.5 19.6L7 25Z" fill="#e86a38" />
  <path d="M14.2 21.5L18.8 18.6L22.5 21L21.5 24.6L17.2 26.5L13.8 23.8Z" fill="#f4f2ed" />
</svg>
```

### UI Icons

- Use Lucide (`lucide-react` / `lucide-react-native`) at `1.75px`–`2px` stroke weight.
- Avoid generic lightning bolt (`Zap`) placeholders or gradient/shadow filters on action icons.

---

## 5. Motion & Transitions

- **Interactive transitions:** `150ms`–`220ms` using `cubic-bezier(0.16, 1, 0.3, 1)` (`ease-beam`).
- **Continuous animation:** Keep continuous ring-pulse motion (`1.8s` `radar-sweep`) strictly on the empty-state peer discovery radar. Avoid idle `animate-ping`, `animate-bounce`, or pulsing halos on cards and active transfer modals.
