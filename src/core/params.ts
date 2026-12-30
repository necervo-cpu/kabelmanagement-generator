export const REFERENCE_GRID = {
  sizeMm: 250,
  divisions: 25,
} as const;

export type VariantKey = 'all' | 'v1' | 'v2' | 'v3' | 'v4' | 'v5' | 'v6' | 'v7';
export type SingleVariantKey = Exclude<VariantKey, 'all'>;

export interface V1ClipParams {
  deskThickness: number;
  padAllowance: number;
  cableCount: number;
  cableDiameter: number;
  wallThickness: number;
  depth: number;
}

export interface V2JChannelParams {
  length: number;
  innerDepth: number;
  backHeight: number;
  frontLipHeight: number;
  wallThickness: number;
  screwHoleDiameter: number;
  cableNotches: number;
  countersink: number;
}

export interface V3DesktopParams {
  cableCount: number;
  cableDiameter: number;
  depth: number;
  height: number;
  screwHoleDiameter: number;
  countersink: number;
}

export interface V4HookParams {
  innerWidth: number;
  innerHeight: number;
  wallThickness: number;
  depth: number;
  screwHoleDiameter: number;
  divider: number;
  countersink: number;
}

export interface V5PowerBrickParams {
  innerWidth: number;
  innerHeight: number;
  depth: number;
  wallThickness: number;
  screwHoleDiameter: number;
  countersink: number;
}

export interface V6PowerStripParams {
  stripWidth: number;
  stripHeight: number;
  depth: number;
  wallThickness: number;
  screwHoleDiameter: number;
  countersink: number;
}

export interface V7GrommetParams {
  holeDiameter: number;
  deskThickness: number;
  flangeWidth: number;
  wallThickness: number;
  cableSlotWidth: number;
}

export interface AllVariantParams {
  v1: V1ClipParams;
  v2: V2JChannelParams;
  v3: V3DesktopParams;
  v4: V4HookParams;
  v5: V5PowerBrickParams;
  v6: V6PowerStripParams;
  v7: V7GrommetParams;
}

export interface ParamFieldMeta {
  key: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  kind?: 'range' | 'toggle';
}

export interface VariantMeta {
  key: VariantKey;
  title: string;
  shortTitle: string;
  description: string;
  icon: string;
  fileSlug: string;
}

export interface QuickPreset {
  id: string;
  label: string;
  icon: string;
  apply: (params: AllVariantParams) => AllVariantParams;
}

export const SINGLE_VARIANT_KEYS: SingleVariantKey[] = [
  'v1',
  'v2',
  'v3',
  'v4',
  'v5',
  'v6',
  'v7',
];

export const VARIANT_LIST: VariantMeta[] = [
  {
    key: 'all',
    title: 'Alle 7 Varianten',
    shortTitle: 'Alle 7',
    description: 'Alle 7 Modelle gemeinsam in der Übersicht',
    icon: 'grid_view',
    fileSlug: 'alle-7-varianten',
  },
  {
    key: 'v1',
    title: 'V1 · Tischkanten-Clip',
    shortTitle: 'V1 Clip',
    description: 'C-Klemme mit Kabelaufnahmen oben',
    icon: 'unfold_more',
    fileSlug: 'v1-tischkanten-clip',
  },
  {
    key: 'v2',
    title: 'V2 · Untertisch-J-Kanal',
    shortTitle: 'V2 J-Kanal',
    description: 'Modulares Schraub-Profil für unten',
    icon: 'horizontal_rule',
    fileSlug: 'v2-untertisch-j-kanal',
  },
  {
    key: 'v3',
    title: 'V3 · Desktop-Kabelhalter',
    shortTitle: 'V3 Halter',
    description: 'Flacher Mehrfachhalter für oben',
    icon: 'view_column',
    fileSlug: 'v3-desktop-kabelhalter',
  },
  {
    key: 'v4',
    title: 'V4 · Untertisch-Kabelhaken',
    shortTitle: 'V4 Haken',
    description: 'Stabiler C-/J-Haken für Kabelbündel',
    icon: 'turn_right',
    fileSlug: 'v4-untertisch-kabelhaken',
  },
  {
    key: 'v5',
    title: 'V5 · Netzteilhalter',
    shortTitle: 'V5 Netzteil',
    description: 'U-Bügel für Netzteile & Docks',
    icon: 'battery_charging_full',
    fileSlug: 'v5-netzteilhalter',
  },
  {
    key: 'v6',
    title: 'V6 · Steckdosenhalter',
    shortTitle: 'V6 Leiste',
    description: '2er-Set Bügel für Mehrfachsteckdose',
    icon: 'power',
    fileSlug: 'v6-steckdosenhalter',
  },
  {
    key: 'v7',
    title: 'V7 · Kabeldurchlass (Tülle)',
    shortTitle: 'V7 Tülle',
    description: 'Runde Tisch-Tülle mit Steckeröffnung',
    icon: 'adjust',
    fileSlug: 'v7-kabeldurchlass',
  },
];

export const PARAM_FIELDS: Record<SingleVariantKey, ParamFieldMeta[]> = {
  v1: [
    { key: 'deskThickness', label: 'Tischplattenstärke', unit: 'mm', min: 15, max: 45, step: 0.5 },
    { key: 'padAllowance', label: 'Filz-/Pad-Zugabe', unit: 'mm', min: 0, max: 2, step: 0.5 },
    { key: 'cableCount', label: 'Kabelanzahl', unit: 'Stk', min: 2, max: 6, step: 1 },
    { key: 'cableDiameter', label: 'Kabeldurchmesser', unit: 'mm', min: 4, max: 10, step: 0.2 },
    { key: 'wallThickness', label: 'Wandstärke', unit: 'mm', min: 3, max: 6, step: 0.5 },
    { key: 'depth', label: 'Tiefe / Druckhöhe', unit: 'mm', min: 16, max: 40, step: 1 },
  ],
  v2: [
    { key: 'length', label: 'Modullänge', unit: 'mm', min: 40, max: 220, step: 5 },
    { key: 'innerDepth', label: 'Innenbreite', unit: 'mm', min: 30, max: 80, step: 2 },
    { key: 'backHeight', label: 'Rückwandhöhe', unit: 'mm', min: 35, max: 90, step: 1 },
    { key: 'frontLipHeight', label: 'Haltekante vorn', unit: 'mm', min: 15, max: 45, step: 1 },
    { key: 'wallThickness', label: 'Wandstärke', unit: 'mm', min: 3, max: 6, step: 0.5 },
    { key: 'screwHoleDiameter', label: 'Bohrungs-Ø', unit: 'mm', min: 3, max: 6, step: 0.2 },
    { key: 'cableNotches', label: 'Kabel-Auslässe vorn', unit: 'Stk', min: 0, max: 3, step: 1 },
    { key: 'countersink', label: '90°-Senkung (Senkkopf)', unit: '', min: 0, max: 1, step: 1, kind: 'toggle' },
  ],
  v3: [
    { key: 'cableCount', label: 'Kabelanzahl', unit: 'Stk', min: 2, max: 8, step: 1 },
    { key: 'cableDiameter', label: 'Kabeldurchmesser', unit: 'mm', min: 4, max: 10, step: 0.2 },
    { key: 'depth', label: 'Tiefe', unit: 'mm', min: 20, max: 50, step: 1 },
    { key: 'height', label: 'Höhe', unit: 'mm', min: 12, max: 24, step: 1 },
    { key: 'screwHoleDiameter', label: 'Schraubloch-Ø (0=ohne)', unit: 'mm', min: 0, max: 5, step: 0.5 },
    { key: 'countersink', label: '90°-Senkung (Senkkopf)', unit: '', min: 0, max: 1, step: 1, kind: 'toggle' },
  ],
  v4: [
    { key: 'innerWidth', label: 'Öffnungsbreite', unit: 'mm', min: 20, max: 60, step: 2 },
    { key: 'innerHeight', label: 'Öffnungshöhe', unit: 'mm', min: 20, max: 60, step: 2 },
    { key: 'wallThickness', label: 'Wandstärke', unit: 'mm', min: 4, max: 8, step: 0.5 },
    { key: 'depth', label: 'Breite / Druckhöhe', unit: 'mm', min: 16, max: 45, step: 1 },
    { key: 'screwHoleDiameter', label: 'Bohrungs-Ø', unit: 'mm', min: 3, max: 6, step: 0.2 },
    { key: 'divider', label: 'Mittelsteg (2 Kammern)', unit: '', min: 0, max: 1, step: 1, kind: 'toggle' },
    { key: 'countersink', label: '90°-Senkung (Senkkopf)', unit: '', min: 0, max: 1, step: 1, kind: 'toggle' },
  ],
  v5: [
    { key: 'innerWidth', label: 'Netzteilbreite', unit: 'mm', min: 40, max: 110, step: 2 },
    { key: 'innerHeight', label: 'Netzteilhöhe', unit: 'mm', min: 22, max: 55, step: 1 },
    { key: 'depth', label: 'Bügeltiefe', unit: 'mm', min: 25, max: 80, step: 5 },
    { key: 'wallThickness', label: 'Wandstärke', unit: 'mm', min: 3.5, max: 6, step: 0.5 },
    { key: 'screwHoleDiameter', label: 'Bohrungs-Ø', unit: 'mm', min: 3, max: 6, step: 0.2 },
    { key: 'countersink', label: '90°-Senkung (Senkkopf)', unit: '', min: 0, max: 1, step: 1, kind: 'toggle' },
  ],
  v6: [
    { key: 'stripWidth', label: 'Leistenbreite', unit: 'mm', min: 45, max: 90, step: 1 },
    { key: 'stripHeight', label: 'Leistenhöhe', unit: 'mm', min: 30, max: 55, step: 1 },
    { key: 'depth', label: 'Bügeltiefe', unit: 'mm', min: 18, max: 40, step: 2 },
    { key: 'wallThickness', label: 'Wandstärke', unit: 'mm', min: 3.5, max: 6, step: 0.5 },
    { key: 'screwHoleDiameter', label: 'Bohrungs-Ø', unit: 'mm', min: 3, max: 6, step: 0.2 },
    { key: 'countersink', label: '90°-Senkung (Senkkopf)', unit: '', min: 0, max: 1, step: 1, kind: 'toggle' },
  ],
  v7: [
    { key: 'holeDiameter', label: 'Bohrloch-Ø', unit: 'mm', min: 35, max: 80, step: 1 },
    { key: 'deskThickness', label: 'Tischplattenstärke', unit: 'mm', min: 15, max: 45, step: 1 },
    { key: 'flangeWidth', label: 'Randbreite', unit: 'mm', min: 6, max: 14, step: 1 },
    { key: 'wallThickness', label: 'Wandstärke', unit: 'mm', min: 2.5, max: 5, step: 0.5 },
    { key: 'cableSlotWidth', label: 'Kabelöffnung', unit: 'mm', min: 14, max: 40, step: 2 },
  ],
};

export const DEFAULT_PARAMS: AllVariantParams = {
  v1: {
    deskThickness: 25,
    padAllowance: 0,
    cableCount: 4,
    cableDiameter: 6.8,
    wallThickness: 4,
    depth: 22,
  },
  v2: {
    length: 70,
    innerDepth: 44,
    backHeight: 52,
    frontLipHeight: 24,
    wallThickness: 4,
    screwHoleDiameter: 4.2,
    cableNotches: 0,
    countersink: 0,
  },
  v3: {
    cableCount: 5,
    cableDiameter: 6.8,
    depth: 28,
    height: 16,
    screwHoleDiameter: 3.5,
    countersink: 0,
  },
  v4: {
    innerWidth: 36,
    innerHeight: 32,
    wallThickness: 6,
    depth: 26,
    screwHoleDiameter: 4.2,
    divider: 0,
    countersink: 0,
  },
  v5: {
    innerWidth: 68,
    innerHeight: 34,
    depth: 40,
    wallThickness: 4,
    screwHoleDiameter: 4.2,
    countersink: 0,
  },
  v6: {
    stripWidth: 58,
    stripHeight: 40,
    depth: 24,
    wallThickness: 4,
    screwHoleDiameter: 4.2,
    countersink: 0,
  },
  v7: {
    holeDiameter: 60,
    deskThickness: 25,
    flangeWidth: 8,
    wallThickness: 3,
    cableSlotWidth: 22,
  },
};

export const QUICK_PRESETS: QuickPreset[] = [
  {
    id: 'desk-25',
    label: 'Tisch 25 mm',
    icon: 'desk',
    apply: (p) => ({
      ...p,
      v1: sanitizeVariantParams('v1', { ...p.v1, deskThickness: 25 }),
      v7: sanitizeVariantParams('v7', { ...p.v7, deskThickness: 25 }),
    }),
  },
  {
    id: 'ikea-34',
    label: 'IKEA 34 mm',
    icon: 'table_restaurant',
    apply: (p) => ({
      ...p,
      v1: sanitizeVariantParams('v1', { ...p.v1, deskThickness: 34 }),
      v7: sanitizeVariantParams('v7', { ...p.v7, deskThickness: 34 }),
    }),
  },
  {
    id: 'usbc',
    label: 'USB-C (4.6 mm)',
    icon: 'usb',
    apply: (p) => ({
      ...p,
      v1: sanitizeVariantParams('v1', { ...p.v1, cableDiameter: 4.6 }),
      v3: sanitizeVariantParams('v3', { ...p.v3, cableDiameter: 4.6 }),
    }),
  },
  {
    id: 'power',
    label: 'Strom (8.6 mm)',
    icon: 'electrical_services',
    apply: (p) => ({
      ...p,
      v1: sanitizeVariantParams('v1', { ...p.v1, cableDiameter: 8.6 }),
      v3: sanitizeVariantParams('v3', { ...p.v3, cableDiameter: 8.6 }),
    }),
  },
];

export function applyQuickPreset(params: AllVariantParams, presetId: string): AllVariantParams {
  const preset = QUICK_PRESETS.find((p) => p.id === presetId);
  return preset ? preset.apply(params) : params;
}

export function cloneDefaultParams(): AllVariantParams {
  return {
    v1: { ...DEFAULT_PARAMS.v1 },
    v2: { ...DEFAULT_PARAMS.v2 },
    v3: { ...DEFAULT_PARAMS.v3 },
    v4: { ...DEFAULT_PARAMS.v4 },
    v5: { ...DEFAULT_PARAMS.v5 },
    v6: { ...DEFAULT_PARAMS.v6 },
    v7: { ...DEFAULT_PARAMS.v7 },
  };
}

function isPlainRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function clampField(value: unknown, fallback: number, meta: ParamFieldMeta): number {
  const num = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN;
  if (!Number.isFinite(num)) return fallback;
  if (meta.kind === 'toggle') return num >= 0.5 ? 1 : 0;
  const clamped = Math.min(meta.max, Math.max(meta.min, num));
  if (meta.step >= 1) return Math.round(clamped);
  return Number((Math.round(clamped / meta.step) * meta.step).toFixed(2));
}

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function sanitizeVariantParams<K extends SingleVariantKey>(
  key: K,
  raw: unknown,
): AllVariantParams[K] {
  const defaults = DEFAULT_PARAMS[key] as unknown as Record<string, number>;
  const result: Record<string, number> = { ...defaults };
  if (!isPlainRecord(raw)) {
    return result as unknown as AllVariantParams[K];
  }
  for (const field of PARAM_FIELDS[key]) {
    if (FORBIDDEN_KEYS.has(field.key)) continue;
    if (Object.prototype.hasOwnProperty.call(raw, field.key)) {
      result[field.key] = clampField(raw[field.key], defaults[field.key], field);
    }
  }
  // Ensure J-channel always leaves a usable cable insertion gap (>= 14 mm or 2 * wallThickness)
  if (key === 'v2') {
    const maxLip = Math.max(15, result.backHeight - Math.max(14, result.wallThickness * 2));
    if (result.frontLipHeight > maxLip) {
      result.frontLipHeight = maxLip;
    }
  }
  // Ensure desktop holder always keeps a solid floor under the cable bores (>= 3 mm)
  if (key === 'v3') {
    const minHeight = Math.min(24, Math.ceil(result.cableDiameter + 5.5));
    if (result.height < minHeight) {
      result.height = minHeight;
    }
  }
  // Ensure grommet cable slot fits comfortably inside the inner bore
  if (key === 'v7') {
    const maxSlot = Math.max(14, result.holeDiameter - result.wallThickness * 2 - 4);
    if (result.cableSlotWidth > maxSlot) {
      result.cableSlotWidth = Math.floor(maxSlot);
    }
  }
  return result as unknown as AllVariantParams[K];
}

export function sanitizeParams(raw: unknown): AllVariantParams {
  if (!isPlainRecord(raw)) return cloneDefaultParams();
  const out = cloneDefaultParams();
  const target = out as unknown as Record<string, unknown>;
  for (const k of SINGLE_VARIANT_KEYS) {
    if (Object.prototype.hasOwnProperty.call(raw, k)) {
      target[k] = sanitizeVariantParams(k, raw[k]);
    }
  }
  return out;
}
