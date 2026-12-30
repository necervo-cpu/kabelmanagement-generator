import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  buildReferencePlate,
  buildSceneGroup,
  buildV1Clip,
  buildV2JChannel,
  buildV3DesktopHolder,
  buildV4CableHook,
  buildV5PowerBrickHolder,
  buildV6PowerStripMount,
  buildV7DeskGrommet,
} from '../src/core/geometry';
import { DEFAULT_PARAMS, REFERENCE_GRID, SINGLE_VARIANT_KEYS } from '../src/core/params';

function countVertices(obj: THREE.Object3D): number {
  let total = 0;
  obj.traverse((node) => {
    if (node instanceof THREE.Mesh) {
      const pos = node.geometry.getAttribute('position');
      if (pos) total += pos.count;
    }
  });
  return total;
}

function countMeshes(obj: THREE.Object3D): number {
  let total = 0;
  obj.traverse((node) => {
    if (node instanceof THREE.Mesh) total += 1;
  });
  return total;
}

describe('parametric 3D geometry builders', () => {
  it('builds all 7 printable variants grounded at Y = 0 with positive geometry', () => {
    const specs: Array<[THREE.Group, number]> = [
      [buildV1Clip(DEFAULT_PARAMS.v1), 1],
      [buildV2JChannel(DEFAULT_PARAMS.v2), 1],
      [buildV3DesktopHolder(DEFAULT_PARAMS.v3), 1],
      [buildV4CableHook(DEFAULT_PARAMS.v4), 1],
      [buildV5PowerBrickHolder(DEFAULT_PARAMS.v5), 1],
      [buildV6PowerStripMount(DEFAULT_PARAMS.v6), 2],
      [buildV7DeskGrommet(DEFAULT_PARAMS.v7), 1],
    ];

    for (const [part, expectedMeshes] of specs) {
      expect(countMeshes(part)).toBe(expectedMeshes);
      expect(countVertices(part)).toBeGreaterThan(24);
      const box = new THREE.Box3().setFromObject(part);
      const size = new THREE.Vector3();
      box.getSize(size);
      expect(size.x).toBeGreaterThan(10);
      expect(size.y).toBeGreaterThan(10);
      expect(size.z).toBeGreaterThan(10);
      expect(box.min.y).toBeCloseTo(0, 2);
    }
  });

  it('supports optional features (V1 padAllowance, V2 notches, V3 countersink, V4 divider)', () => {
    const v1Pad = buildV1Clip({ ...DEFAULT_PARAMS.v1, padAllowance: 2 });
    const v1Std = buildV1Clip(DEFAULT_PARAMS.v1);
    const v1PadSize = new THREE.Box3().setFromObject(v1Pad).getSize(new THREE.Vector3());
    const v1StdSize = new THREE.Box3().setFromObject(v1Std).getSize(new THREE.Vector3());
    expect(v1PadSize.z).toBeGreaterThan(v1StdSize.z + 1.5);

    const v2Notched = buildV2JChannel({ ...DEFAULT_PARAMS.v2, cableNotches: 2, countersink: 1 });
    expect(countMeshes(v2Notched)).toBe(1);

    const v3Cs = buildV3DesktopHolder({ ...DEFAULT_PARAMS.v3, countersink: 1 });
    expect(countMeshes(v3Cs)).toBe(1);

    const v4Div = buildV4CableHook({ ...DEFAULT_PARAMS.v4, divider: 1, countersink: 1 });
    expect(countMeshes(v4Div)).toBe(1);
    expect(countVertices(v4Div)).toBeGreaterThan(countVertices(buildV4CableHook(DEFAULT_PARAMS.v4)));
  });

  it('omits side mounting tabs on V3 when screwHoleDiameter is 0', () => {
    const withTabs = buildV3DesktopHolder(DEFAULT_PARAMS.v3);
    const withoutTabs = buildV3DesktopHolder({ ...DEFAULT_PARAMS.v3, screwHoleDiameter: 0 });
    const sizeWith = new THREE.Box3().setFromObject(withTabs).getSize(new THREE.Vector3());
    const sizeWithout = new THREE.Box3().setFromObject(withoutTabs).getSize(new THREE.Vector3());
    expect(sizeWithout.x).toBeLessThan(sizeWith.x - 20);
  });

  it('builds neutral reference plate with exact 250 x 250 mm footprint tagged as build plate', () => {
    const plate = buildReferencePlate();
    expect(plate.userData.isBuildPlate).toBe(true);
    const box = new THREE.Box3().setFromObject(plate);
    const size = new THREE.Vector3();
    box.getSize(size);
    expect(size.x).toBeCloseTo(REFERENCE_GRID.sizeMm, 1);
    expect(size.z).toBeCloseTo(REFERENCE_GRID.sizeMm, 1);
    expect(box.max.y).toBeLessThanOrEqual(0.1);
  });

  it('builds every variant via buildSceneGroup with positive dimensions', () => {
    for (const key of SINGLE_VARIANT_KEYS) {
      const result = buildSceneGroup(DEFAULT_PARAMS, key, true);
      expect(result.partDimensions.sizeX).toBeGreaterThan(0);
      expect(result.partDimensions.sizeY).toBeGreaterThan(0);
      expect(result.partDimensions.sizeZ).toBeGreaterThan(0);
      const partsGroup = result.group.getObjectByName('Export_Parts');
      expect(partsGroup?.children).toHaveLength(1);
    }
  });
});
