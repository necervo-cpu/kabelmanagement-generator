export interface ChangelogEntry {
  version: string;
  date: string;
  notes: string[];
}

export const CHANGELOG: ChangelogEntry[] = [
  {
    version: '1.0.1',
    date: '2026-12-30',
    notes: [
      'Generator vollständig druckerneutral umgestellt (alle Drucker-Hinweise entfernt).',
      'Neutrales 10-mm-Referenzraster (250 × 250 mm) und neutrale Außenmaß-Anzeige im UI.',
      'Druckerneutraler STL-Header („Kabelmanagement-Generator - mm“).',
    ],
  },
  {
    version: '1.0.0',
    date: '2026-12-30',
    notes: [
      'Erstveröffentlichung für Anycubic Kobra 3 V2 (255 × 255 × 260 mm).',
      '4 parametrische Varianten: Tischkanten-Clip, Untertisch-J-Kanal, Desktop-Kabelhalter und Untertisch-Kabelhaken.',
      'Interaktive Three.js-3D-Vorschau mit zuschaltbarer Druckplatte und Bauraum-Prüfung.',
      'Direkter binärer STL-Export für Slicer (einzeln oder alle 4 gemeinsam ohne Druckplatte).',
    ],
  },
];
