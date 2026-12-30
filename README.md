# Kabelmanagement-Generator

Parametrischer 3D-Generator für druckbare Kabelhalterungen im Browser – mit direkter Live-Vorschau und sofortigem STL-Export für jeden Slicer.

**Live-Demo:** https://necervo-cpu.github.io/kabelmanagement-generator/

## Funktionen

- **4 parametrische Varianten** einzeln oder gemeinsam in der Übersicht konfigurierbar
- **Interaktive 3D-Vorschau** (Three.js) mit Kamera-Presets (`Iso`, `Oben`, `Vorne`, `Reset`) und zuschaltbarem `10 mm`-Referenzraster (`250 × 250 mm`)
- **Direkter binärer STL-Export** (Z-up, bündig auf `Z = 0`, ohne Referenzraster) als **watertight Single-Mesh**
- **Druckerneutral** – alle Maße in Millimetern, keine Bindung an ein bestimmtes Druckermodell
- **Darstellung & PWA** – Dunkel-, Hell- und System-Modus sowie Offline-Unterstützung über Service Worker (in Produktion)

## Die 4 Varianten

| Variante | Einsatz | Wichtige Parameter & Konstruktionsdetails |
|---|---|---|
| **V1 · Tischkanten-Clip** | Seitlich an der Tischkante aufstecken | C-Klemme mit Einführfase, leichtem Klemmtaper und verrundeten Kanten; **2–6 Kabel** (Ø `4–10 mm`), Tischplattenstärke **`15–45 mm`**, symmetrisch zentrierte `0.78×d` Keyhole-Schlitze mit Einführtrichter |
| **V2 · Untertisch-J-Kanal** | Modular unter der Tischplatte verschrauben | Verrundetes J-Profil mit halbrunder Vorderlippe, **Außenflansch** für freien 0°-Schraubendreher-Zugang und 2 selbsttragenden **Teardrop-Bohrungen**; Länge **`40–220 mm`**, garantiertes Einfädelmaß (`≥ 14 mm`) |
| **V3 · Desktop-Kabelhalter** | Flach auf der Tischplatte (schrauben oder kleben) | **2–8 Kabel** mit `0.78×d` Keyholes und Einführtrichtern; abgesenkte **4-mm-Schraublaschen** mit `R = 3.5 mm` oder ohne Schraubloch (`0 mm`) für plane Klebe-Unterseite; automatischer Bodenstärken-Schutz (`≥ 3 mm`) |
| **V4 · Untertisch-Kabelhaken** | Kabelbündel unter der Tischplatte führen | Stabiler C-/J-Haken mit verrundeten Ecken und halbrunder Haltekante, **Außenflansch** mit 2 hintereinanderliegenden **Teardrop-Bohrungen** für freien 0°-Zugang ohne Kollision mit der Vorderlippe |

Alle vier Varianten lassen sich als einzelne `.stl`-Datei oder gesammelt als `kabelmanagement-alle-4-varianten.stl` herunterladen.

## 3D-Druck-Hinweise

Alle exportierten STL-Dateien liegen bereits in optimaler, **support-freier** Druckorientierung flach auf `Z = 0`:

- **Material:** PLA oder PETG (PETG bietet bei **V1** mehr Elastizität beim Aufstecken auf die Tischkante)
- **Schichthöhe:** `0.2 mm`
- **Wandlinien (Perimeter):** `3–4`
- **Infill:** `15–25 %`
- **Tipp:** Bei sehr langen **V2**-Segmenten (z. B. `> 150 mm`) im Slicer optional einen **Brim** für bessere Betthaftung aktivieren.

> [!NOTE]
> Die **V1–V4**-Geometrien nutzen 2D-Profil-Radien, Einführtrichter (`45°`) und Teardrop-Bohrungen (`45°`), damit keine Stützstrukturen nötig sind und Klemmspalte maßhaltig bleiben.

## Lokal starten & entwickeln

```bash
npm install
npm run dev      # Lokaler Entwicklungsserver (Vite)
npm test         # Unit-Tests (Vitest)
npm run build    # TypeScript-Prüfung & Produktions-Build (dist/)
```

### Tech-Stack & Deployment

- **Frontend:** TypeScript, HTML, CSS (Dark/Light/System-Theme)
- **3D & Export:** Three.js (`ExtrudeGeometry`, eigene watertight Seam-Merge-Helfer, binärer STL-Exporter)
- **Build & Tests:** Vite, Vitest
- **Hosting:** Automatischer Build & Deployment via **GitHub Actions** auf **GitHub Pages** (`.github/workflows/deploy-pages.yml`)
