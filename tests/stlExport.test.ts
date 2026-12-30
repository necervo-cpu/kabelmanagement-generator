import { describe, expect, it } from 'vitest';
import { buildSceneGroup } from '../src/core/geometry';
import { DEFAULT_PARAMS, SINGLE_VARIANT_KEYS } from '../src/core/params';
import { buildStlFilename, exportGroupToBinarySTL } from '../src/core/stlExport';

describe('binary STL exporter', () => {
  it('exports valid binary STL matching 84 + 50 * triangleCount and grounded at Z = 0', () => {
    const { group } = buildSceneGroup(DEFAULT_PARAMS, 'v1', true);
    const buffer = exportGroupToBinarySTL(group);
    const view = new DataView(buffer);
    const triCount = view.getUint32(80, true);
    const headerBytes = new Uint8Array(buffer, 0, 80);
    const headerText = new TextDecoder().decode(headerBytes).replace(/\0+$/, '');
    expect(headerText).toBe('Kabelmanagement-Generator - mm');
    expect(headerText).not.toMatch(/kobra|anycubic/i);

    expect(triCount).toBeGreaterThan(0);
    expect(buffer.byteLength).toBe(84 + triCount * 50);

    let minZ = Infinity;
    for (let i = 0; i < triCount; i++) {
      const base = 84 + i * 50;
      for (const zOff of [20, 32, 44]) {
        const z = view.getFloat32(base + zOff, true);
        if (z < minZ) minZ = z;
      }
    }
    expect(minZ).toBeCloseTo(0, 3);
  });

  it('excludes the build plate mesh from exported STL', () => {
    const withPlate = buildSceneGroup(DEFAULT_PARAMS, 'v3', true).group;
    const withoutPlate = buildSceneGroup(DEFAULT_PARAMS, 'v3', false).group;

    const bufWith = exportGroupToBinarySTL(withPlate);
    const bufWithout = exportGroupToBinarySTL(withoutPlate);

    expect(bufWith.byteLength).toBe(bufWithout.byteLength);
  });

  it('generates clean filenames for every variant', () => {
    expect(buildStlFilename('all')).toBe('kabelmanagement-alle-7-varianten.stl');
    for (const key of SINGLE_VARIANT_KEYS) {
      expect(buildStlFilename(key)).toMatch(/^kabelmanagement-v[1-7]-[a-z0-9-]+\.stl$/);
    }
  });
});
