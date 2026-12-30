import * as THREE from 'three';
import { REFERENCE_GRID, type AllVariantParams, type VariantKey } from './params';
import { buildV1Clip, buildV3DesktopHolder, buildV7DeskGrommet } from './geometryDesktop';
import {
  buildV2JChannel,
  buildV4CableHook,
  buildV5PowerBrickHolder,
  buildV6PowerStripMount,
} from './geometryUnderDesk';

export {
  buildV1Clip,
  buildV2JChannel,
  buildV3DesktopHolder,
  buildV4CableHook,
  buildV5PowerBrickHolder,
  buildV6PowerStripMount,
  buildV7DeskGrommet,
};

export interface SceneBuildResult {
  group: THREE.Group;
  partDimensions: { sizeX: number; sizeY: number; sizeZ: number };
}

const COLORS = {
  plate: 0x26282c,
  plateBorder: 0x3f434a,
} as const;

export function buildReferencePlate(): THREE.Group {
  const plateGroup = new THREE.Group();
  plateGroup.name = 'Reference_Grid_Plate';
  plateGroup.userData.isBuildPlate = true;

  const plateThickness = 2;
  const geo = new THREE.BoxGeometry(
    REFERENCE_GRID.sizeMm,
    plateThickness,
    REFERENCE_GRID.sizeMm,
  );
  const mat = new THREE.MeshStandardMaterial({
    color: COLORS.plate,
    roughness: 0.85,
    metalness: 0.15,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = -plateThickness / 2;
  mesh.receiveShadow = true;
  mesh.userData.isBuildPlate = true;
  plateGroup.add(mesh);

  const grid = new THREE.GridHelper(
    REFERENCE_GRID.sizeMm,
    REFERENCE_GRID.divisions,
    0x555b66,
    0x3a3f47,
  );
  grid.position.y = 0.05;
  grid.userData.isBuildPlate = true;
  plateGroup.add(grid);

  const edges = new THREE.EdgesGeometry(geo);
  const border = new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({ color: COLORS.plateBorder }),
  );
  border.position.y = -plateThickness / 2;
  border.userData.isBuildPlate = true;
  plateGroup.add(border);

  return plateGroup;
}

export function buildSceneGroup(
  params: AllVariantParams,
  viewMode: VariantKey,
  showPlate: boolean,
): SceneBuildResult {
  const root = new THREE.Group();
  root.name = 'Kabelmanagement_Scene';

  const partsGroup = new THREE.Group();
  partsGroup.name = 'Export_Parts';

  if (viewMode === 'all') {
    const v1 = buildV1Clip(params.v1);
    const v2 = buildV2JChannel(params.v2);
    const v3 = buildV3DesktopHolder(params.v3);
    const v4 = buildV4CableHook(params.v4);
    const v5 = buildV5PowerBrickHolder(params.v5);
    const v6 = buildV6PowerStripMount(params.v6);
    const v7 = buildV7DeskGrommet(params.v7);

    // Clean 2-row overview grid on the reference plate (no overlaps)
    v1.position.set(-76, v1.position.y, -68);
    v2.position.set(0, v2.position.y, -68);
    v3.position.set(78, v3.position.y, -68);
    v4.position.set(-88, v4.position.y, 38);
    v5.position.set(-2, v5.position.y, 38);
    v6.position.set(92, v6.position.y, 44);
    v7.position.set(0, v7.position.y, 92);

    partsGroup.add(v1, v2, v3, v4, v5, v6, v7);
  } else if (viewMode === 'v1') {
    partsGroup.add(buildV1Clip(params.v1));
  } else if (viewMode === 'v2') {
    partsGroup.add(buildV2JChannel(params.v2));
  } else if (viewMode === 'v3') {
    partsGroup.add(buildV3DesktopHolder(params.v3));
  } else if (viewMode === 'v4') {
    partsGroup.add(buildV4CableHook(params.v4));
  } else if (viewMode === 'v5') {
    partsGroup.add(buildV5PowerBrickHolder(params.v5));
  } else if (viewMode === 'v6') {
    partsGroup.add(buildV6PowerStripMount(params.v6));
  } else {
    partsGroup.add(buildV7DeskGrommet(params.v7));
  }

  partsGroup.updateMatrixWorld(true);
  const partsBox = new THREE.Box3().setFromObject(partsGroup);
  const partsSize = new THREE.Vector3();
  partsBox.getSize(partsSize);

  root.add(partsGroup);
  if (showPlate) {
    root.add(buildReferencePlate());
  }

  return {
    group: root,
    partDimensions: {
      sizeX: Number(partsSize.x.toFixed(1)),
      sizeY: Number(partsSize.y.toFixed(1)),
      sizeZ: Number(partsSize.z.toFixed(1)),
    },
  };
}
