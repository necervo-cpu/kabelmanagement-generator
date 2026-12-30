import './styles/tokens.css';
import './styles/layout.css';
import { buildSceneGroup } from './core/geometry';
import { fetchGitHubStarCount } from './core/githubStars';
import { applyTranslationsToDom, t, type Language } from './core/i18n';
import { SINGLE_VARIANT_KEYS, type SingleVariantKey, type VariantKey } from './core/params';
import { buildStlFilename, exportGroupToBinarySTL } from './core/stlExport';
import { encodeStateToHash } from './core/urlState';
import { buildZipArchive } from './core/zipExport';
import { AppStore, type AppState, type MobileTab, type ThemeChoice } from './state/store';
import {
  renderDimensionsBadge,
  renderParamsPanel,
  renderPresetsBar,
  renderVariantList,
} from './ui/controls';
import { SettingsModalController } from './ui/settingsModal';
import { ViewportController, type CameraPreset } from './ui/viewport';

function resolveTheme(choice: ThemeChoice): 'dark' | 'light' {
  if (choice === 'light' || choice === 'dark') return choice;
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

function applyThemeToDocument(choice: ThemeChoice): void {
  const effective = resolveTheme(choice);
  document.documentElement.setAttribute('data-hp-theme', effective);
  const meta = document.getElementById('meta-theme-color');
  if (meta) {
    meta.setAttribute('content', effective === 'light' ? '#F5F5F5' : '#141416');
  }
}

function mustEl<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing UI element: #${id}`);
  return el as T;
}

function triggerDownload(buffer: ArrayBuffer, filename: string, mime = 'model/stl'): void {
  const blob = new Blob([buffer], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

let toastTimer: number | null = null;
function showToast(el: HTMLElement, message: string): void {
  el.textContent = message;
  el.hidden = false;
  if (toastTimer !== null) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    el.hidden = true;
    toastTimer = null;
  }, 2400);
}

function boot(): void {
  const appVersion = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '1.2.1';
  mustEl('app-version-label').textContent = `v${appVersion}`;

  const appShell = mustEl('app-shell');
  const variantsDesktop = mustEl('variants-container-desktop');
  const variantsMobile = mustEl('variants-container-mobile');
  const presetsDesktop = mustEl('presets-container-desktop');
  const presetsMobile = mustEl('presets-container-mobile');
  const paramsDesktop = mustEl('params-container-desktop');
  const paramsMobile = mustEl('params-container-mobile');
  const fitDesktop = mustEl('fit-badge-desktop');
  const fitMobile = mustEl('fit-badge-mobile');
  const hudDims = mustEl('hud-dims');
  const toastEl = mustEl('viewport-toast');
  const plateToggleBtn = mustEl<HTMLButtonElement>('btn-toggle-plate');

  const store = new AppStore();
  applyThemeToDocument(store.getState().theme);
  applyTranslationsToDom(store.getState().language);

  const viewport = new ViewportController(
    mustEl<HTMLCanvasElement>('three-canvas'),
    mustEl('viewport-stage'),
  );

  const settings = new SettingsModalController({
    backdrop: mustEl('settings-backdrop'),
    dialog: mustEl('settings-dialog'),
    closeBtn: mustEl<HTMLButtonElement>('btn-close-settings'),
    checkUpdateBtn: mustEl<HTMLButtonElement>('btn-check-update'),
    updateStatusEl: mustEl('update-status'),
    versionEl: mustEl('settings-version'),
    buildDateEl: mustEl('settings-build-date'),
    appVersion,
    onThemeChange: (choice) => {
      store.setTheme(choice);
      applyThemeToDocument(choice);
      viewport.syncThemeBackground();
    },
    onLanguageChange: (lang) => {
      store.setLanguage(lang);
      applyTranslationsToDom(lang);
      renderPresetsBar(presetsDesktop, lang, handlePreset);
      renderPresetsBar(presetsMobile, lang, handlePreset);
      renderState(store.getState(), true);
    },
  });
  settings.setActiveThemeChoice(store.getState().theme);
  settings.setActiveLanguage(store.getState().language);

  let prevVariant: VariantKey | null = null;
  let prevLang: Language | null = null;
  let lastBuildDims = { sizeX: 0, sizeY: 0, sizeZ: 0 };

  const renderState = (state: AppState, forceParamsRebuild: boolean): void => {
    appShell.setAttribute('data-mobile-tab', state.mobileTab);

    plateToggleBtn.classList.toggle('is-active', state.showBuildPlate);
    plateToggleBtn.setAttribute('aria-pressed', state.showBuildPlate ? 'true' : 'false');

    const variantChanged = prevVariant !== state.activeVariant;
    const langChanged = prevLang !== state.language;
    prevVariant = state.activeVariant;
    prevLang = state.language;

    renderVariantList(
      variantsDesktop,
      state.activeVariant,
      state.language,
      (v) => store.setActiveVariant(v),
      true,
    );
    renderVariantList(
      variantsMobile,
      state.activeVariant,
      state.language,
      (v) => {
        store.setActiveVariant(v);
        store.setMobileTab('viewer');
        window.requestAnimationFrame(() => viewport.forceResize());
      },
      false,
    );

    if (forceParamsRebuild || variantChanged || langChanged) {
      const handleParamChange = (v: SingleVariantKey, field: string, value: number): void => {
        store.updateParam(v, field, value);
      };
      renderParamsPanel(paramsDesktop, state, handleParamChange);
      renderParamsPanel(paramsMobile, state, handleParamChange);
    }

    const built = buildSceneGroup(state.params, state.activeVariant, state.showBuildPlate);
    viewport.setSceneGroup(built.group, variantChanged);
    lastBuildDims = built.partDimensions;

    renderDimensionsBadge(fitDesktop, lastBuildDims, state.language);
    renderDimensionsBadge(fitMobile, lastBuildDims, state.language);
    hudDims.textContent = `${lastBuildDims.sizeX.toFixed(1)} × ${lastBuildDims.sizeZ.toFixed(1)} × ${lastBuildDims.sizeY.toFixed(1)} mm`;

    const tabBtns = document.querySelectorAll<HTMLButtonElement>('.tab-btn[data-tab]');
    for (const btn of tabBtns) {
      const isActive = btn.dataset.tab === state.mobileTab;
      btn.classList.toggle('is-active', isActive);
      if (isActive) {
        btn.setAttribute('aria-current', 'page');
      } else {
        btn.removeAttribute('aria-current');
      }
    }
  };

  const handlePreset = (presetId: string): void => {
    store.applyPreset(presetId);
    renderState(store.getState(), true);
    showToast(toastEl, t(store.getState().language, 'toastPresetApplied'));
  };
  renderPresetsBar(presetsDesktop, store.getState().language, handlePreset);
  renderPresetsBar(presetsMobile, store.getState().language, handlePreset);

  store.subscribe((next) => renderState(next, false));
  renderState(store.getState(), true);

  // Camera presets
  const camButtons = document.querySelectorAll<HTMLButtonElement>('[data-cam]');
  for (const btn of camButtons) {
    btn.addEventListener('click', () => {
      const preset = (btn.dataset.cam ?? 'iso') as CameraPreset;
      viewport.applyCameraPreset(preset);
      for (const b of camButtons) {
        const mark = preset !== 'reset' && b === btn;
        b.classList.toggle('is-active', mark);
      }
      if (preset === 'reset') {
        const isoBtn = document.querySelector<HTMLButtonElement>('[data-cam="iso"]');
        isoBtn?.classList.add('is-active');
      }
    });
  }

  plateToggleBtn.addEventListener('click', () => {
    store.setShowBuildPlate(!store.getState().showBuildPlate);
  });

  // STL export buttons (never includes the reference grid)
  const doExport = (): void => {
    const group = viewport.getCurrentGroup();
    if (!group) return;
    const buffer = exportGroupToBinarySTL(group);
    const filename = buildStlFilename(store.getState().activeVariant);
    triggerDownload(buffer, filename);
    showToast(toastEl, `${t(store.getState().language, 'toastExported')}: ${filename}`);
  };
  mustEl('btn-export-stl-desktop').addEventListener('click', doExport);
  mustEl('btn-export-stl-mobile').addEventListener('click', doExport);

  // Export all 7 variants as separate STLs inside one ZIP archive
  const doZipExport = (): void => {
    const currentParams = store.getState().params;
    const entries = SINGLE_VARIANT_KEYS.map((key) => {
      const built = buildSceneGroup(currentParams, key, false);
      const stlBuf = exportGroupToBinarySTL(built.group);
      return { name: buildStlFilename(key), data: new Uint8Array(stlBuf) };
    });
    const zipBuf = buildZipArchive(entries);
    triggerDownload(zipBuf, 'kabelmanagement-alle-7-varianten.zip', 'application/zip');
    showToast(toastEl, t(store.getState().language, 'toastZipExported'));
  };
  mustEl('btn-export-zip-desktop').addEventListener('click', doZipExport);
  mustEl('btn-export-zip-mobile').addEventListener('click', doZipExport);

  // Share configuration link via URL hash
  const doShareLink = async (): Promise<void> => {
    const s = store.getState();
    const hash = encodeStateToHash(s.activeVariant, s.params);
    window.history.replaceState(null, '', hash);
    const fullUrl = window.location.href;
    try {
      await navigator.clipboard.writeText(fullUrl);
      showToast(toastEl, t(s.language, 'toastLinkCopied'));
    } catch {
      showToast(toastEl, t(s.language, 'toastLinkUpdated'));
    }
  };
  mustEl('btn-share-link').addEventListener('click', () => {
    void doShareLink();
  });
  mustEl('btn-share-link-mobile').addEventListener('click', () => {
    void doShareLink();
  });

  const doReset = (): void => {
    store.resetParams();
    if (window.location.hash.startsWith('#cfg=')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    renderState(store.getState(), true);
    showToast(toastEl, t(store.getState().language, 'toastReset'));
  };
  mustEl('btn-reset-desktop').addEventListener('click', doReset);
  mustEl('btn-reset-mobile').addEventListener('click', doReset);

  // Settings openers
  const openSettingsDesktop = mustEl<HTMLButtonElement>('btn-open-settings-desktop');
  const openSettingsMobile = mustEl<HTMLButtonElement>('btn-open-settings-mobile');
  openSettingsDesktop.addEventListener('click', () => settings.open(openSettingsDesktop));
  openSettingsMobile.addEventListener('click', () => settings.open(openSettingsMobile));

  // Mobile bottom tabs
  const tabBtns = document.querySelectorAll<HTMLButtonElement>('.tab-btn[data-tab]');
  for (const btn of tabBtns) {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab as MobileTab;
      if (tab === 'viewer' || tab === 'variants' || tab === 'params') {
        store.setMobileTab(tab);
        if (tab === 'viewer' || tab === 'params') {
          window.requestAnimationFrame(() => viewport.forceResize());
        }
      }
    });
  }

  window.addEventListener('orientationchange', () => {
    window.setTimeout(() => viewport.forceResize(), 120);
  });

  // React to OS theme changes when set to 'system'
  window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => {
    if (store.getState().theme === 'system') {
      applyThemeToDocument('system');
      viewport.syncThemeBackground();
    }
  });

  // Populate live GitHub star badges cleanly (silent fallback if offline or rate-limited)
  void fetchGitHubStarCount().then((count) => {
    if (count === null) return;
    for (const el of document.querySelectorAll<HTMLElement>('.gh-star-count')) {
      el.textContent = String(count);
      el.hidden = false;
    }
  });

  if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
    window.addEventListener('load', () => {
      if (import.meta.env.PROD) {
        navigator.serviceWorker.register('./sw.js').catch(() => {
          // Ignore registration errors in restricted environments
        });
      } else {
        navigator.serviceWorker.getRegistrations().then((regs) => {
          for (const reg of regs) {
            void reg.unregister();
          }
        });
      }
    });
  }
}

boot();
