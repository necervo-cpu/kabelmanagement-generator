# Kabelmanagement-Generator

Parametrischer 3D-Generator für druckbare Kabelhalterungen im Browser – mit direkter Live-Vorschau, Schnell-Presets, Link-Sharing und sofortigem STL-/ZIP-Export für jeden Slicer.

**Live-Demo:** https://necervo-cpu.github.io/kabelmanagement-generator/

## Funktionen

- **7 parametrische Varianten** einzeln oder gemeinsam in der Übersicht konfigurierbar
- **Schnell-Presets** für typische Schreibtische (`Tisch 25 mm`, `IKEA 34 mm`) und Kabel (`USB-C 4.6 mm`, `Strom 8.6 mm`)
- **Interaktive 3D-Vorschau** (Three.js) mit Kamera-Presets (`Iso`, `Oben`, `Vorne`, `Reset`) und zuschaltbarem `10 mm`-Referenzraster (`250 × 250 mm`)
- **Direkter STL- & ZIP-Export** (binär, Z-up, bündig auf `Z = 0`, ohne Referenzraster) als **watertight Single-Mesh** — einzeln, gesammelt oder als **ZIP mit allen 7 Einzel-STLs**
- **Konfiguration per Link teilen** (speichert Variante und alle Maße direkt in der URL)
- **Druckerneutral** – alle Maße in Millimetern, keine Bindung an ein bestimmtes Druckermodell
- **Darstellung & PWA** – Dunkel-, Hell- und System-Modus sowie Offline-Unterstützung über Service Worker (in Produktion)

## Die 7 Varianten

| Variante | Einsatz | Wichtige Parameter & Konstruktionsdetails |
|---|---|---|
| **V1 · Tischkanten-Clip** | Seitlich an der Tischkante aufstecken | C-Klemme mit Einführfase, Klemmtaper und verrundeten Kanten; **2–6 Kabel** (Ø `4–10 mm`), Tischplatte **`15–45 mm`**, optionale **Filz-/Pad-Zugabe (`0–2 mm`)**, symmetrische `0.78×d` Keyhole-Schlitze mit Einführtrichter |
| **V2 · Untertisch-J-Kanal** | Modular unter der Tischplatte verschrauben | Verrundetes J-Profil mit halbrunder Vorderlippe, **Außenflansch** für freien 0°-Zugang, **Teardrop-Bohrungen**, optionale **90°-Senkung** und **0–3 Kabel-Auslässe vorn**; Länge **`40–220 mm`**, Einfädelmaß `≥ 14 mm` |
| **V3 · Desktop-Kabelhalter** | Flach auf der Tischplatte (schrauben oder kleben) | **2–8 Kabel** mit `0.78×d` Keyholes und Einführtrichtern; abgesenkte **Schraublaschen** mit optionaler **90°-Senkung** oder ohne Schraubloch (`0 mm`) für plane Klebe-Unterseite; Bodenstärken-Schutz `≥ 3 mm` |
| **V4 · Untertisch-Kabelhaken** | Kabelbündel unter der Tischplatte führen | Stabiler C-/J-Haken mit Außenflansch, 2 hintereinanderliegenden **Teardrop-Bohrungen**, optionaler **90°-Senkung** und zuschaltbarem **Mittelsteg (2 Kammern)** für getrennte Strom-/Datenkabel |
| **V5 · Netzteilhalter** | Netzteile & Docks unter der Tischplatte | Parametrischer U-Bügel (`40–110 × 22–55 mm`, Tiefe `25–80 mm`) mit zwei symmetrischen **Außenflanschen**, Teardrop-Bohrungen und optionaler **90°-Senkung** |
| **V6 · Steckdosenhalter** | Mehrfachsteckdose unter der Tischplatte | **2er-Set** stabiler U-Bügel (`45–90 × 30–55 mm`, Tiefe `18–40 mm`) mit Außenflanschen, Teardrop-Bohrungen und optionaler **90°-Senkung** |
| **V7 · Kabeldurchlass (Tülle)** | Bestehende Tischbohrungen sauber einfassen | Runde Tülle (`Ø 35–80 mm`, Plattenstärke `15–45 mm`, Randbreite `6–14 mm`) mit offenem C-Schlitz für Stecker — liegt support-frei auf dem Zierrand (`Z = 0`) |

## 3D-Druck-Hinweise

Alle exportierten STL-Dateien liegen bereits in optimaler, **support-freier** Druckorientierung flach auf `Z = 0`:

- **Material:** PLA oder PETG (PETG bietet bei **V1** mehr Elastizität beim Aufstecken auf die Tischkante)
- **Schichthöhe:** `0.2 mm`
- **Wandlinien (Perimeter):** `3–4`
- **Infill:** `15–25 %`
- **Tipp:** Bei sehr langen **V2**-Segmenten (z. B. `> 150 mm`) im Slicer optional einen **Brim** für bessere Betthaftung aktivieren.

> [!NOTE]
> Die **V1–V7**-Geometrien nutzen 2D-Profil-Radien, Einführtrichter (`45°`), echte 90°-Senkungen (optional) und Teardrop-Bohrungen (`45°`), damit keine Stützstrukturen nötig sind und Klemmspalte maßhaltig bleiben.

## Lokal starten & entwickeln

```bash
npm install
npm run dev      # Lokaler Entwicklungsserver (Vite)
npm test         # Unit-Tests (Vitest)
npm run build    # TypeScript-Prüfung & Produktions-Build (dist/)
```

### Tech-Stack & Deployment

- **Frontend:** TypeScript, HTML, CSS (Dark/Light/System-Theme)
- **3D & Export:** Three.js (eigene watertight Seam-Merge- & Senkungs-Helfer, binärer STL- & Store-ZIP-Exporter)
- **Build & Tests:** Vite, Vitest
- **Hosting:** Automatischer Build & Deployment via **GitHub Actions** auf **GitHub Pages** (`.github/workflows/deploy-pages.yml`)
