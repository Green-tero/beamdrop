# BeamDrop — Brand & Design Tokens

> **Version:** 1.2  
> **Category:** Open-Source Local P2P File & Text Transfer Utility  
> **Logo Asset:** [`assets/logo.png`](assets/logo.png) · [`assets/logo.svg`](assets/logo.svg) (`32x32` vector mark)

---

## 1. Visual Direction

BeamDrop uses a tactile paper-and-ink print aesthetic with `1.5px` crisp outlines, warm parchment light surfaces (`#ece5d5` / `#f8f4ea`) paired with an optional deep ink dark mode (`#121211` / `#1b1a18`), and vermilion orange (`#ff5a1f`) reserved for active focus, direct beams, and primary actions.

### Design Principles

- **Crisp hairline outlines:** Panels, action pills, dropzones, and radar nodes use `1.5px` high-contrast borders (`var(--bd-ink)`) without blur blobs or decorative drop-shadows.
- **Readable light paper default + ink dark mode:** Light mode (`#ece5d5` canvas, `#f8f4ea` elevated paper, `#161513` ink) and dark mode (`#121211` canvas, `#1b1a18` paper, `#f1ecdf` cream ink) share identical semantics via CSS custom properties.
- **Functional vermilion & pine status:** Vermilion (`#ff5a1f` light / `#ff6a2f` dark) marks active selection and outbound transfer progress; pine green (`#168a4a` light / `#4ed486` dark) verifies `Direct LAN` connections and completed transfers.
- **Stable metrics & bidirectional hygiene:** Byte counters, transfer rates, and percentages use `tabular-nums`; technical identifiers (`dir="ltr"` on web, `writingDirection: 'ltr'` on mobile) remain isolated inside RTL Persian views.

---

## 2. Color Tokens

### Warm Paper Light (Default — `:root`)

| Token | Value | Role |
| :--- | :--- | :--- |
| `--bd-bg` | `#ece5d5` | Root viewport canvas and modal inset fields |
| `--bd-paper` | `#f8f4ea` | Sidebar, cards, tool buttons, dialogs |
| `--bd-ink` | `#161513` | Primary typography, borders (`1.5px`), inverse active pills |
| `--bd-muted` | `#6d685b` | Secondary labels, subtitles, OS/browser metadata |
| `--bd-acc` | `#ff5a1f` | Selected orbital node, `P2P` stamp, upload fill, send buttons |
| `--bd-ok` | `#168a4a` | Live indicator dot, `Direct LAN`, completed progress |
| `--bd-soft` | `rgba(22, 21, 19, 0.16)` | Concentric radar rings, dashed dividers, subtle hover |

### Deep Ink Dark (`:root[data-theme='dark']`)

| Token | Value | Role |
| :--- | :--- | :--- |
| `--bd-bg` | `#121211` | Dark viewport canvas |
| `--bd-paper` | `#1b1a18` | Elevated card & rail surfaces |
| `--bd-ink` | `#f1ecdf` | Cream-ink primary text and `1.5px` borders |
| `--bd-muted` | `#98927f` | Secondary metadata copy |
| `--bd-acc` | `#ff6a2f` | Dark-adjusted vermilion accent |
| `--bd-ok` | `#4ed486` | Dark-adjusted verified / complete green |
| `--bd-soft` | `rgba(241, 236, 223, 0.18)` | Radar rings and dashed dividers |

---

## 3. Logo & Iconography

The `<BeamDropLogo />` vector mark sits on an `#1a1a18` tile with `#37362f` border, `#ff5a1f` outer orbital arc & beam, and `#f4efe3` inner arc & peer nodes:

```xml
<svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect x="0.5" y="0.5" width="31" height="31" rx="8" fill="#1a1a18" stroke="#37362f" stroke-width="1" />
  <path d="M5.5 23.5A13 13 0 1 1 22.5 27.2" stroke="#ff5a1f" stroke-width="2" stroke-linecap="round" />
  <path d="M7.6 19.8A9.5 9.5 0 1 1 24.4 19.8" stroke="#f4efe3" stroke-width="2" stroke-linecap="round" />
  <path d="M11.5 10.8L15.2 8.5L20 11.4L19.2 14.6L15 16.8L11.5 14.2Z" fill="#f4efe3" />
  <path d="M7 25L20.5 16.5L17.5 19.6L7 25Z" fill="#ff5a1f" />
  <path d="M14.2 21.5L18.8 18.6L22.5 21L21.5 24.6L17.2 26.5L13.8 23.8Z" fill="#f4efe3" />
</svg>
```
