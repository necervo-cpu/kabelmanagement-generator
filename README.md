# Cable Management Generator

A free, browser-based parametric 3D generator for printable cable management mounts — with live 3D preview, quick presets, shareable links, and instant watertight STL/ZIP export for any slicer.

**Live Demo:** https://necervo-cpu.github.io/kabelmanagement-generator/

> **Bilingual UI (EN / DE):** Automatically detects your browser language (English by default, German for `de-*` locales) with a **Deutsch / English** toggle inside **Settings**.

## Features

- **7 parametric cable management designs** tailored in millimeters
- **Quick presets** for common desk thicknesses (`Desk 25 mm`, `IKEA 34 mm`) and cables (`USB-C 4.6 mm`, `Power 8.6 mm`)
- **Interactive 3D preview** (Three.js) with camera presets (`Iso`, `Top`, `Front`, `Reset`) and toggleable `10 mm` reference grid (`250 × 250 mm`)
- **Responsive on every device** — compact 2-column desktop sidebar, tablet 2-column grids, and **live split-screen 3D preview** inside the mobile/tablet **Parameters** tab (side-by-side in landscape)
- **Direct STL & ZIP export** — binary, Z-up, grounded at `Z = 0`, watertight mesh (single STL or **one-click ZIP with all 7 individual STLs**)
- **Shareable configuration links** — encodes active variant and parameters directly into the URL hash
- **Printer-agnostic** — pure millimeter geometry, zero lock-in to any printer model
- **Themes & PWA** — Dark, Light, and System themes plus offline Service Worker support in production

## The 7 Variants

| Variant | Use Case | Key Parameters & Print Features |
|---|---|---|
| **V1 · Desk-Edge Clip** | Slides onto the side of a desk edge | C-clamp with lead-in chamfer, slight clamping taper & rounded corners; **2–6 cables** (`4–10 mm`), **`15–45 mm` desk**, optional **felt/pad allowance (`0–2 mm`)**, symmetric `0.78×d` keyhole slots with 45° funnels |
| **V2 · Under-Desk J-Channel** | Screws underneath the desktop | Rounded J-profile with anti-chafe front lip, **outer mounting flange** for straight 0° screwdriver access, **45° teardrop screw holes**, optional **90° countersinks**, and **0–3 front cable notches**; length **`40–220 mm`** |
| **V3 · Desktop Cable Holder** | Flat on top of the desk (screw or tape) | **2–8 cables** with `0.78×d` keyholes & 45° funnels; low-profile **screw tabs** with optional **90° countersinks** or tabless (`0 mm`) flat bottom for double-sided tape; automatic `≥ 3 mm` floor guard |
| **V4 · Under-Desk Cable Hook** | Routes cable bundles under the desk | Sturdy C/J-hook with outer flange, 2 inline **teardrop screw holes**, optional **90° countersinks**, and toggleable **center divider (2 bays)** to separate power and data cables |
| **V5 · Power Brick Holder** | Holds laptop/monitor bricks & docks | Parametric U-bracket (`40–110 × 22–55 mm`, depth `25–80 mm`) with dual **outer mounting flanges**, teardrop holes & optional **90° countersinks** |
| **V6 · Power Strip Mount** | Mounts a power strip under the desk | **Pair of matching U-brackets** (`45–90 × 30–55 mm`, depth `18–40 mm`) with outer flanges, teardrop holes & optional **90° countersinks** |
| **V7 · Desk Grommet** | Finishes round cable pass-through holes | Round grommet (`Ø 35–80 mm`, desk thickness `15–45 mm`, flange `6–14 mm`) with open C-slot for plugs — prints upside down on its trim ring (`Z = 0`, support-free) |

## 3D Printing Tips

Every exported STL is already oriented flat on `Z = 0` for **support-free FDM printing**:

- **Material:** PLA or PETG (PETG gives **V1** extra flexibility for clamping onto desk edges)
- **Layer height:** `0.2 mm`
- **Perimeters / walls:** `3–4`
- **Infill:** `15–25 %`
- **Tip:** For very long **V2** modules (e.g. `> 150 mm`), consider enabling a **brim** in your slicer for better bed adhesion.

## Local Development

```bash
npm install
npm run dev      # Start Vite dev server
npm test         # Run unit tests (Vitest)
npm run build    # Type-check & build production bundle (dist/)
```

### Tech Stack & Deployment

- **Frontend:** TypeScript, HTML, CSS (Dark/Light/System theme, built-in DE/EN i18n)
- **3D & Export:** Three.js (watertight seam-merge & countersink helpers, binary STL & zero-dep STORE ZIP exporter)
- **Build & Tests:** Vite, Vitest
- **Hosting:** Automated build & deploy via **GitHub Actions** to **GitHub Pages** (`.github/workflows/deploy-pages.yml`)
