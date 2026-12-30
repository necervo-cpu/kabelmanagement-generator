import { describe, expect, it } from 'vitest';
import {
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
      cableCount: 0,
      cableDiameter: -5,
      wallThickness: Number.NaN,
      depth: 100,
    });
    expect(v1.deskThickness).toBe(45);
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

  it('ignores prototype pollution keys safely', () => {
    const raw = JSON.parse('{"__proto__":{"polluted":true},"v3":{"cableCount":6}}');
    const sanitized = sanitizeParams(raw);
    expect(sanitized.v3.cableCount).toBe(6);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
});
