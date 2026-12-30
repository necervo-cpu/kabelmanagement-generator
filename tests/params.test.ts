import { describe, expect, it } from 'vitest';
import {
  applyQuickPreset,
  DEFAULT_PARAMS,
  sanitizeParams,
  sanitizeVariantParams,
} from '../src/core/params';

describe('params sanitization and bounds', () => {
  it('returns defaults for null/invalid input', () => {
    expect(sanitizeParams(null)).toEqual(DEFAULT_PARAMS);
    expect(sanitizeParams('invalid')).toEqual(DEFAULT_PARAMS);
    expect(sanitizeParams(123)).toEqual(DEFAULT_PARAMS);
  });

  it('clamps extreme, negative, and NaN values safely', () => {
    const v1 = sanitizeVariantParams('v1', {
      deskThickness: 999,
      padAllowance: 5,
      cableCount: 0,
      cableDiameter: -5,
      wallThickness: Number.NaN,
      depth: 100,
    });
    expect(v1.deskThickness).toBe(45);
    expect(v1.padAllowance).toBe(2);
    expect(v1.cableCount).toBe(2);
    expect(v1.cableDiameter).toBe(4);
    expect(v1.wallThickness).toBe(DEFAULT_PARAMS.v1.wallThickness);
    expect(v1.depth).toBe(40);
  });

  it('avoids floating-point artifacts for decimal step values', () => {
    const v1 = sanitizeVariantParams('v1', { cableDiameter: 6.8 });
    expect(String(v1.cableDiameter)).toBe('6.8');
  });

  it('clamps J-channel front lip to leave at least 14 mm insertion gap', () => {
    const v2 = sanitizeVariantParams('v2', {
      backHeight: 35,
      wallThickness: 3,
      frontLipHeight: 45,
    });
    expect(v2.frontLipHeight).toBe(21);

    const v2Thick = sanitizeVariantParams('v2', {
      backHeight: 35,
      wallThickness: 6,
      frontLipHeight: 45,
    });
    expect(v2Thick.frontLipHeight).toBe(21);
  });

  it('enforces minimum floor thickness under V3 desktop holder cable bores', () => {
    const v3 = sanitizeVariantParams('v3', {
      cableDiameter: 10,
      height: 12,
    });
    expect(v3.height).toBeGreaterThanOrEqual(16);
  });

  it('clamps V7 grommet cableSlotWidth inside the inner bore', () => {
    const v7 = sanitizeVariantParams('v7', {
      holeDiameter: 35,
      wallThickness: 5,
      cableSlotWidth: 40,
    });
    expect(v7.cableSlotWidth).toBeLessThanOrEqual(21);
  });

  it('normalizes toggle fields strictly to 0 or 1', () => {
    const v4 = sanitizeVariantParams('v4', { divider: 0.9, countersink: -1 });
    expect(v4.divider).toBe(1);
    expect(v4.countersink).toBe(0);
  });

  it('applies quick presets across linked variants', () => {
    const ikea = applyQuickPreset(DEFAULT_PARAMS, 'ikea-34');
    expect(ikea.v1.deskThickness).toBe(34);
    expect(ikea.v7.deskThickness).toBe(34);

    const usbc = applyQuickPreset(DEFAULT_PARAMS, 'usbc');
    expect(usbc.v1.cableDiameter).toBe(4.6);
    expect(usbc.v3.cableDiameter).toBe(4.6);
  });

  it('ignores prototype pollution keys safely', () => {
    const raw = JSON.parse('{"__proto__":{"polluted":true},"v3":{"cableCount":6}}');
    const sanitized = sanitizeParams(raw);
    expect(sanitized.v3.cableCount).toBe(6);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
});
