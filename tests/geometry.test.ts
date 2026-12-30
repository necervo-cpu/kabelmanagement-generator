import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  buildReferencePlate,
  buildSceneGroup,
  buildV1Clip,
  buildV2JChannel,
  buildV3DesktopHolder,
  buildV4CableHook,
} from '../src/core/geometry';
import { DEFAULT_PARAMS, REFERENCE_GRID } from '../src/core/params';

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
  it('builds all 4 printable variants as single meshes grounded at Y = 0 with positive geometry', () => {
    const builders = [
      buildV1Clip(DEFAULT_PARAMS.v1),
      buildV2JChannel(DEFAULT_PARAMS.v2),
      buildV3DesktopHolder(DEFAULT_PARAMS.v3),
      buildV4CableHook(DEFAULT_PARAMS.v4),
    ];

    for (const part of builders) {
      expect(countMeshes(part)).toBe(1);
      expect(countVertices(part)).toBeGreaterThan(24);
      part.traverse((node) => {
        if (node instanceof THREE.Mesh && node.geometry instanceof THREE.ExtrudeGeometry) {
          const capGroup = node.geometry.groups.find((g) => g.materialIndex === 0);
          expect(capGroup?.count ?? 0).toBeGreaterThan(0);
        }
      });
      const box = new THREE.Box3().setFromObject(part);
      const size = new THREE.Vector3();
      box.getSize(size);
      expect(size.x).toBeGreaterThan(10);
      expect(size.y).toBeGreaterThan(10);
      expect(size.z).toBeGreaterThan(10);
      expect(box.min.y).toBeCloseTo(0, 2);
    }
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

  it('arranges all 4 default variants together with positive dimensions', () => {
    const result = buildSceneGroup(DEFAULT_PARAMS, 'all', true);
    expect(result.partDimensions.sizeX).toBeGreaterThan(0);
    expect(result.partDimensions.sizeY).toBeGreaterThan(0);
    expect(result.partDimensions.sizeZ).toBeGreaterThan(0);
    const partsGroup = result.group.getObjectByName('Export_Parts');
    expect(partsGroup?.children).toHaveLength(4);
  });
});
