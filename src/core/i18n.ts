import type { SingleVariantKey } from './params';

export type Language = 'de' | 'en';

export interface VariantCopy {
  title: string;
  shortTitle: string;
  description: string;
}

const UI_STRINGS = {
  de: {
    pageTitle: 'Kabelmanagement-Generator',
    skipLink: 'Direkt zur 3D-Vorschau',
    brandSub: 'Parametrischer 3D-Generator',
    variantsLabel: 'Varianten',
    variantsHeadingMobile: 'Varianten',
    variantsAriaSelect: 'Varianten auswählen',
    presetsLabel: 'Schnell-Presets',
    paramsLabel: 'Parameter',
    paramsHeadingMobile: 'Parameter',
    paramsAriaEdit: 'Parameter einstellen',
    exportStl: 'STL exportieren',
    exportStlShort: 'STL',
    exportZip: 'ZIP',
    exportZipTitle: 'Alle 7 Varianten als einzelne STLs im ZIP-Archiv',
    shareLink: 'Link',
    shareLinkTitle: 'Aktuelle Konfiguration als Link kopieren',
    reset: 'Reset',
    resetTitle: 'Standardwerte wiederherstellen',
    camIso: 'Iso',
    camTop: 'Oben',
    camFront: 'Vorne',
    camResetTitle: 'Ansicht zurücksetzen',
    camGroupAria: 'Kamera-Ansichten',
    gridToggle: 'Raster',
    gridToggleAria: 'Referenzraster ein- oder ausblenden',
    hudHint: 'Ziehen: Drehen · Scroll: Zoom · Rechtsklick: Verschieben',
    canvasAria: 'Interaktive 3D-Vorschau des Kabelmanagements',
    tabViewer: '3D-Vorschau',
    tabVariants: 'Varianten',
    tabParams: 'Parameter',
    tabBarAria: 'Hauptnavigation',
    sidebarAria: 'Steuerung und Varianten',
    viewerAria: '3D-Vorschau',
    settingsOpenAria: 'Einstellungen öffnen',
    settingsOpenTitle: 'Einstellungen',
    settingsCloseAria: 'Einstellungen schließen',
    settingsTitle: 'Einstellungen',
    themeLabel: 'Darstellung',
    themeAria: 'Farbschema',
    themeDark: 'Dunkel',
    themeLight: 'Hell',
    themeSystem: 'System',
    languageLabel: 'Sprache',
    languageAria: 'Sprache auswählen',
    appInfoLabel: 'App-Info und Updates',
    versionLabel: 'Version',
    buildDateLabel: 'Build-Datum',
    checkUpdate: 'Nach Updates prüfen',
    dimensionsPrefix: 'Außenmaße',
    toastExported: 'Exportiert',
    toastZipExported: 'ZIP mit 7 Einzel-STLs exportiert',
    toastPresetApplied: 'Schnell-Preset übernommen',
    toastLinkCopied: 'Konfigurations-Link kopiert',
    toastLinkUpdated: 'Link in Adresszeile aktualisiert',
    toastReset: 'Standardwerte wiederhergestellt',
    updateChecking: 'Prüfe auf neue Version …',
    updateFailed: 'Update-Prüfung fehlgeschlagen.',
    updateOffline: 'Offline – Update-Prüfung aktuell nicht möglich.',
    starOnGithub: 'Auf GitHub bewerten',
    starShort: 'Star',
    starAria: 'Projekt auf GitHub mit einem Stern bewerten',
  },
  en: {
    pageTitle: 'Cable Management Generator',
    skipLink: 'Skip to 3D preview',
    brandSub: 'Parametric 3D Generator',
    variantsLabel: 'Variants',
    variantsHeadingMobile: 'Variants',
    variantsAriaSelect: 'Select variants',
    presetsLabel: 'Quick presets',
    paramsLabel: 'Parameters',
    paramsHeadingMobile: 'Parameters',
    paramsAriaEdit: 'Adjust parameters',
    exportStl: 'Export STL',
    exportStlShort: 'STL',
    exportZip: 'ZIP',
    exportZipTitle: 'Export all 7 variants as separate STLs in a ZIP archive',
    shareLink: 'Link',
    shareLinkTitle: 'Copy shareable configuration link',
    reset: 'Reset',
    resetTitle: 'Restore default values',
    camIso: 'Iso',
    camTop: 'Top',
    camFront: 'Front',
    camResetTitle: 'Reset view',
    camGroupAria: 'Camera views',
    gridToggle: 'Grid',
    gridToggleAria: 'Toggle reference grid',
    hudHint: 'Drag: Orbit · Scroll: Zoom · Right-click: Pan',
    canvasAria: 'Interactive 3D cable management preview',
    tabViewer: '3D Preview',
    tabVariants: 'Variants',
    tabParams: 'Parameters',
    tabBarAria: 'Main navigation',
    sidebarAria: 'Controls and variants',
    viewerAria: '3D Preview',
    settingsOpenAria: 'Open settings',
    settingsOpenTitle: 'Settings',
    settingsCloseAria: 'Close settings',
    settingsTitle: 'Settings',
    themeLabel: 'Appearance',
    themeAria: 'Color theme',
    themeDark: 'Dark',
    themeLight: 'Light',
    themeSystem: 'System',
    languageLabel: 'Language',
    languageAria: 'Select language',
    appInfoLabel: 'App info & updates',
    versionLabel: 'Version',
    buildDateLabel: 'Build date',
    checkUpdate: 'Check for updates',
    dimensionsPrefix: 'Dimensions',
    toastExported: 'Exported',
    toastZipExported: 'ZIP with 7 individual STLs exported',
    toastPresetApplied: 'Quick preset applied',
    toastLinkCopied: 'Configuration link copied',
    toastLinkUpdated: 'Link updated in address bar',
    toastReset: 'Defaults restored',
    updateChecking: 'Checking for updates …',
    updateFailed: 'Update check failed.',
    updateOffline: 'Offline – unable to check for updates.',
    starOnGithub: 'Star on GitHub',
    starShort: 'Star',
    starAria: 'Star this project on GitHub',
  },
} as const;

export type TranslationKey = keyof typeof UI_STRINGS.de;

export const VARIANT_COPY: Record<Language, Record<SingleVariantKey, VariantCopy>> = {
  de: {
    v1: { title: 'V1 · Tischkanten-Clip', shortTitle: 'V1 Clip', description: 'C-Klemme mit Kabelaufnahmen oben' },
    v2: { title: 'V2 · Untertisch-J-Kanal', shortTitle: 'V2 J-Kanal', description: 'Modulares Schraub-Profil für unten' },
    v3: { title: 'V3 · Desktop-Kabelhalter', shortTitle: 'V3 Halter', description: 'Flacher Mehrfachhalter für oben' },
    v4: { title: 'V4 · Untertisch-Kabelhaken', shortTitle: 'V4 Haken', description: 'Stabiler C-/J-Haken für Kabelbündel' },
    v5: { title: 'V5 · Netzteilhalter', shortTitle: 'V5 Netzteil', description: 'U-Bügel für Netzteile & Docks' },
    v6: { title: 'V6 · Steckdosenhalter', shortTitle: 'V6 Leiste', description: '2er-Set Bügel für Mehrfachsteckdose' },
    v7: { title: 'V7 · Kabeldurchlass (Tülle)', shortTitle: 'V7 Tülle', description: 'Runde Tisch-Tülle mit Steckeröffnung' },
  },
  en: {
    v1: { title: 'V1 · Desk-Edge Clip', shortTitle: 'V1 Clip', description: 'C-clamp with top cable slots' },
    v2: { title: 'V2 · Under-Desk J-Channel', shortTitle: 'V2 J-Channel', description: 'Modular screw-on raceway' },
    v3: { title: 'V3 · Desktop Cable Holder', shortTitle: 'V3 Holder', description: 'Low-profile multi-slot organizer' },
    v4: { title: 'V4 · Under-Desk Cable Hook', shortTitle: 'V4 Hook', description: 'Sturdy C/J-hook for cable bundles' },
    v5: { title: 'V5 · Power Brick Holder', shortTitle: 'V5 Brick', description: 'U-bracket for bricks & docks' },
    v6: { title: 'V6 · Power Strip Mount', shortTitle: 'V6 Strip', description: 'Pair of brackets for power strips' },
    v7: { title: 'V7 · Desk Grommet', shortTitle: 'V7 Grommet', description: 'Round pass-through with plug slot' },
  },
};

export const PARAM_LABELS: Record<Language, Record<SingleVariantKey, Record<string, string>>> = {
  de: {
    v1: {
      deskThickness: 'Tischplattenstärke',
      padAllowance: 'Filz-/Pad-Zugabe',
      cableCount: 'Kabelanzahl',
      cableDiameter: 'Kabeldurchmesser',
      wallThickness: 'Wandstärke',
      depth: 'Tiefe / Druckhöhe',
    },
    v2: {
      length: 'Modullänge',
      innerDepth: 'Innenbreite',
      backHeight: 'Rückwandhöhe',
      frontLipHeight: 'Haltekante vorn',
      wallThickness: 'Wandstärke',
      screwHoleDiameter: 'Bohrungs-Ø',
      cableNotches: 'Kabel-Auslässe vorn',
      countersink: '90°-Senkung (Senkkopf)',
    },
    v3: {
      cableCount: 'Kabelanzahl',
      cableDiameter: 'Kabeldurchmesser',
      depth: 'Tiefe',
      height: 'Höhe',
      screwHoleDiameter: 'Schraubloch-Ø (0=ohne)',
      countersink: '90°-Senkung (Senkkopf)',
    },
    v4: {
      innerWidth: 'Öffnungsbreite',
      innerHeight: 'Öffnungshöhe',
      wallThickness: 'Wandstärke',
      depth: 'Breite / Druckhöhe',
      screwHoleDiameter: 'Bohrungs-Ø',
      divider: 'Mittelsteg (2 Kammern)',
      countersink: '90°-Senkung (Senkkopf)',
    },
    v5: {
      innerWidth: 'Netzteilbreite',
      innerHeight: 'Netzteilhöhe',
      depth: 'Bügeltiefe',
      wallThickness: 'Wandstärke',
      screwHoleDiameter: 'Bohrungs-Ø',
      countersink: '90°-Senkung (Senkkopf)',
    },
    v6: {
      stripWidth: 'Leistenbreite',
      stripHeight: 'Leistenhöhe',
      depth: 'Bügeltiefe',
      wallThickness: 'Wandstärke',
      screwHoleDiameter: 'Bohrungs-Ø',
      countersink: '90°-Senkung (Senkkopf)',
    },
    v7: {
      holeDiameter: 'Bohrloch-Ø',
      deskThickness: 'Tischplattenstärke',
      flangeWidth: 'Randbreite',
      wallThickness: 'Wandstärke',
      cableSlotWidth: 'Kabelöffnung',
    },
  },
  en: {
    v1: {
      deskThickness: 'Desk thickness',
      padAllowance: 'Felt/pad allowance',
      cableCount: 'Cable count',
      cableDiameter: 'Cable diameter',
      wallThickness: 'Wall thickness',
      depth: 'Depth / print height',
    },
    v2: {
      length: 'Module length',
      innerDepth: 'Inner width',
      backHeight: 'Back wall height',
      frontLipHeight: 'Front lip height',
      wallThickness: 'Wall thickness',
      screwHoleDiameter: 'Screw hole Ø',
      cableNotches: 'Front cable notches',
      countersink: '90° countersink',
    },
    v3: {
      cableCount: 'Cable count',
      cableDiameter: 'Cable diameter',
      depth: 'Depth',
      height: 'Height',
      screwHoleDiameter: 'Screw hole Ø (0=none)',
      countersink: '90° countersink',
    },
    v4: {
      innerWidth: 'Inner width',
      innerHeight: 'Inner height',
      wallThickness: 'Wall thickness',
      depth: 'Width / print height',
      screwHoleDiameter: 'Screw hole Ø',
      divider: 'Center divider (2 bays)',
      countersink: '90° countersink',
    },
    v5: {
      innerWidth: 'Brick width',
      innerHeight: 'Brick height',
      depth: 'Bracket depth',
      wallThickness: 'Wall thickness',
      screwHoleDiameter: 'Screw hole Ø',
      countersink: '90° countersink',
    },
    v6: {
      stripWidth: 'Strip width',
      stripHeight: 'Strip height',
      depth: 'Bracket depth',
      wallThickness: 'Wall thickness',
      screwHoleDiameter: 'Screw hole Ø',
      countersink: '90° countersink',
    },
    v7: {
      holeDiameter: 'Cutout Ø',
      deskThickness: 'Desk thickness',
      flangeWidth: 'Flange width',
      wallThickness: 'Wall thickness',
      cableSlotWidth: 'Cable slot width',
    },
  },
};

export const PRESET_LABELS: Record<Language, Record<string, string>> = {
  de: {
    'desk-25': 'Tisch 25 mm',
    'ikea-34': 'IKEA 34 mm',
    usbc: 'USB-C (4.6 mm)',
    power: 'Strom (8.6 mm)',
  },
  en: {
    'desk-25': 'Desk 25 mm',
    'ikea-34': 'IKEA 34 mm',
    usbc: 'USB-C (4.6 mm)',
    power: 'Power (8.6 mm)',
  },
};

export function detectInitialLanguage(stored: string | null, browserLang?: string): Language {
  if (stored === 'de' || stored === 'en') return stored;
  const nav = (browserLang ?? '').toLowerCase();
  return nav.startsWith('de') ? 'de' : 'en';
}

export function t(lang: Language, key: TranslationKey): string {
  return UI_STRINGS[lang][key];
}

export function getVariantCopy(lang: Language, key: SingleVariantKey): VariantCopy {
  return VARIANT_COPY[lang][key];
}

export function getParamLabel(lang: Language, variant: SingleVariantKey, field: string): string {
  return PARAM_LABELS[lang][variant][field] ?? field;
}

export function getUnitLabel(lang: Language, unit: string): string {
  if (lang === 'en' && unit === 'Stk') return 'pcs';
  return unit;
}

export function getPresetLabel(lang: Language, presetId: string, fallback: string): string {
  return PRESET_LABELS[lang][presetId] ?? fallback;
}

export function formatUpdateAvailable(lang: Language, version: string): string {
  return lang === 'en'
    ? `New version v${version} available. Please reload.`
    : `Neue Version v${version} verfügbar. Bitte Seite neu laden.`;
}

export function formatUpdateCurrent(lang: Language, version: string): string {
  return lang === 'en'
    ? `You are using the latest version (v${version}).`
    : `Du nutzt die aktuelle Version (v${version}).`;
}

export function applyTranslationsToDom(lang: Language): void {
  document.documentElement.lang = lang;
  document.title = t(lang, 'pageTitle');

  for (const el of document.querySelectorAll<HTMLElement>('[data-i18n]')) {
    const key = el.dataset.i18n as TranslationKey | undefined;
    if (key && key in UI_STRINGS[lang]) {
      el.textContent = t(lang, key);
    }
  }
  for (const el of document.querySelectorAll<HTMLElement>('[data-i18n-title]')) {
    const key = el.dataset.i18nTitle as TranslationKey | undefined;
    if (key && key in UI_STRINGS[lang]) {
      el.title = t(lang, key);
    }
  }
  for (const el of document.querySelectorAll<HTMLElement>('[data-i18n-aria]')) {
    const key = el.dataset.i18nAria as TranslationKey | undefined;
    if (key && key in UI_STRINGS[lang]) {
      el.setAttribute('aria-label', t(lang, key));
    }
  }
}
