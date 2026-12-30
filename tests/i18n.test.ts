import { describe, expect, it } from 'vitest';
import {
  detectInitialLanguage,
  PARAM_LABELS,
  PRESET_LABELS,
  VARIANT_COPY,
} from '../src/core/i18n';
import { PARAM_FIELDS, QUICK_PRESETS, SINGLE_VARIANT_KEYS } from '../src/core/params';

describe('i18n language detection and completeness', () => {
  it('respects explicit stored preference over browser language', () => {
    expect(detectInitialLanguage('en', 'de-DE')).toBe('en');
    expect(detectInitialLanguage('de', 'en-US')).toBe('de');
  });

  it('auto-detects German for de-* locales and defaults to English otherwise', () => {
    expect(detectInitialLanguage(null, 'de-DE')).toBe('de');
    expect(detectInitialLanguage(null, 'de-AT')).toBe('de');
    expect(detectInitialLanguage(null, 'en-US')).toBe('en');
    expect(detectInitialLanguage(null, 'fr-FR')).toBe('en');
    expect(detectInitialLanguage(null, '')).toBe('en');
  });

  it('has complete DE and EN copy for every variant, parameter, and preset', () => {
    for (const lang of ['de', 'en'] as const) {
      for (const key of SINGLE_VARIANT_KEYS) {
        expect(VARIANT_COPY[lang][key].title.length).toBeGreaterThan(3);
        expect(VARIANT_COPY[lang][key].shortTitle.length).toBeGreaterThan(2);
        expect(VARIANT_COPY[lang][key].description.length).toBeGreaterThan(4);
        for (const field of PARAM_FIELDS[key]) {
          expect(PARAM_LABELS[lang][key][field.key]?.length ?? 0).toBeGreaterThan(2);
        }
      }
      for (const preset of QUICK_PRESETS) {
        expect(PRESET_LABELS[lang][preset.id]?.length ?? 0).toBeGreaterThan(2);
      }
    }
  });
});
