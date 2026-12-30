import { detectInitialLanguage, type Language } from '../core/i18n';
import {
  applyQuickPreset,
  cloneDefaultParams,
  sanitizeParams,
  sanitizeVariantParams,
  SINGLE_VARIANT_KEYS,
  type AllVariantParams,
  type SingleVariantKey,
  type VariantKey,
} from '../core/params';
import { decodeStateFromHash } from '../core/urlState';

export type ThemeChoice = 'dark' | 'light' | 'system';
export type MobileTab = 'viewer' | 'variants' | 'params';

export interface AppState {
  activeVariant: VariantKey;
  showBuildPlate: boolean;
  params: AllVariantParams;
  theme: ThemeChoice;
  language: Language;
  mobileTab: MobileTab;
}

const STATE_KEY = 'kmg-state-v2';
const THEME_KEY = 'ag-theme';
const LANG_KEY = 'kmg-lang';
const VALID_VARIANTS = new Set<string>(SINGLE_VARIANT_KEYS);

type Listener = (state: AppState) => void;

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota/privacy restrictions cleanly
  }
}

function isVariantKey(val: unknown): val is VariantKey {
  return typeof val === 'string' && VALID_VARIANTS.has(val);
}

function loadInitialTheme(): ThemeChoice {
  const stored = readStorage(THEME_KEY);
  if (stored === 'light' || stored === 'dark' || stored === 'system') return stored;
  return 'dark';
}

function loadInitialLanguage(): Language {
  return detectInitialLanguage(readStorage(LANG_KEY), window.navigator?.language);
}

function loadInitialState(): AppState {
  const language = loadInitialLanguage();
  const fromHash = decodeStateFromHash(window.location.hash);
  if (fromHash) {
    return {
      activeVariant: fromHash.activeVariant,
      showBuildPlate: true,
      params: fromHash.params,
      theme: loadInitialTheme(),
      language,
      mobileTab: 'viewer',
    };
  }

  const defaults: AppState = {
    activeVariant: 'v1',
    showBuildPlate: true,
    params: cloneDefaultParams(),
    theme: loadInitialTheme(),
    language,
    mobileTab: 'viewer',
  };

  const raw = readStorage(STATE_KEY);
  if (!raw) return defaults;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return defaults;
    const obj = parsed as Record<string, unknown>;
    return {
      activeVariant: isVariantKey(obj.activeVariant) ? obj.activeVariant : 'v1',
      showBuildPlate: typeof obj.showBuildPlate === 'boolean' ? obj.showBuildPlate : true,
      params: sanitizeParams(obj.params),
      theme: loadInitialTheme(),
      language,
      mobileTab: 'viewer',
    };
  } catch {
    return defaults;
  }
}

export class AppStore {
  private state: AppState;
  private listeners = new Set<Listener>();

  constructor() {
    this.state = loadInitialState();
  }

  getState(): AppState {
    return this.state;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    writeStorage(
      STATE_KEY,
      JSON.stringify({
        activeVariant: this.state.activeVariant,
        showBuildPlate: this.state.showBuildPlate,
        params: this.state.params,
      }),
    );
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  setActiveVariant(variant: VariantKey): void {
    this.state = { ...this.state, activeVariant: variant };
    this.emit();
  }

  setShowBuildPlate(show: boolean): void {
    this.state = { ...this.state, showBuildPlate: show };
    this.emit();
  }

  setMobileTab(tab: MobileTab): void {
    this.state = { ...this.state, mobileTab: tab };
    this.emit();
  }

  setTheme(theme: ThemeChoice): void {
    this.state = { ...this.state, theme };
    writeStorage(THEME_KEY, theme);
    this.emit();
  }

  setLanguage(language: Language): void {
    this.state = { ...this.state, language };
    writeStorage(LANG_KEY, language);
    this.emit();
  }

  updateParam<K extends SingleVariantKey>(variant: K, field: string, value: number): void {
    const nextVariant = sanitizeVariantParams(variant, {
      ...this.state.params[variant],
      [field]: value,
    });
    this.state = {
      ...this.state,
      params: {
        ...this.state.params,
        [variant]: nextVariant,
      },
    };
    this.emit();
  }

  applyPreset(presetId: string): void {
    this.state = {
      ...this.state,
      params: applyQuickPreset(this.state.params, presetId),
    };
    this.emit();
  }

  resetParams(): void {
    this.state = {
      ...this.state,
      params: cloneDefaultParams(),
    };
    this.emit();
  }
}
