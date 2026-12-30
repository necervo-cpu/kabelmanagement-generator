import * as THREE from 'three';
import {
  REFERENCE_GRID,
  type AllVariantParams,
  type V1ClipParams,
  type V2JChannelParams,
  type V3DesktopParams,
  type V4HookParams,
  type VariantKey,
} from './params';

export interface SceneBuildResult {
  group: THREE.Group;
  partDimensions: { sizeX: number; sizeY: number; sizeZ: number };
}

const COLORS = {
  plate: 0x26282c,
  plateBorder: 0x3f434a,
  v1: 0xd96b52,
  v2: 0x3fa3a8,
  v3: 0xdda83c,
  v4: 0x6ea85e,
} as const;

function makePartMaterial(color: number): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.48,
    metalness: 0.08,
  });
}

function extrudeFlatOnBed(shape: THREE.Shape, heightY: number, material: THREE.Material): THREE.Mesh {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: heightY,
    bevelEnabled: false,
    curveSegments: 24,
  });
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function centerAndGround(obj: THREE.Object3D): THREE.Vector3 {
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  box.getCenter(center);
  box.getSize(size);
  obj.position.x -= center.x;
  obj.position.z -= center.z;
  obj.position.y -= box.min.y;
  obj.updateMatrixWorld(true);
  return size;
}

/**
 * V1: Tischkanten-Clip (C-Klemme + Kabelaufnahmen oben, flach auf Druckbett).
 */
export function buildV1Clip(p: V1ClipParams): THREE.Group {
  const group = new THREE.Group();
  group.name = 'V1_Tischkanten_Clip';

  const t = p.wallThickness;
  const r = p.cableDiameter / 2;
  const slotW = Math.max(2.6, p.cableDiameter * 0.62);
  const pitch = p.cableDiameter + Math.max(4.4, t * 1.1);
  const railPadding = Math.max(7, r + 3.6);
  const topLen = Math.max(44, railPadding * 2 + (p.cableCount - 1) * pitch);
  const bottomLen = Math.min(topLen - 6, Math.max(32, p.deskThickness + 14));
  const railH = Math.max(12, p.cableDiameter + 7.2);
  const totalH = t + p.deskThickness + railH;
  const holeY = t + p.deskThickness + railH - r - 2.1;

  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(bottomLen, 0);
  shape.lineTo(bottomLen, t);
  shape.lineTo(t, t);
  shape.lineTo(t, t + p.deskThickness);
  shape.lineTo(topLen, t + p.deskThickness);
  shape.lineTo(topLen, totalH);

  // Keyholes along top edge from right to left
  const firstCenterX = topLen - railPadding;
  for (let i = 0; i < p.cableCount; i++) {
    const cx = firstCenterX - i * pitch;
    const halfSlot = Math.min(slotW / 2, r * 0.85);
    const dy = Math.sqrt(Math.max(0.01, r * r - halfSlot * halfSlot));
    shape.lineTo(cx + halfSlot, totalH);
    shape.lineTo(cx + halfSlot, holeY + dy);
    const rightAngle = Math.atan2(dy, halfSlot);
    const leftAngle = Math.atan2(dy, -halfSlot);
    shape.absarc(cx, holeY, r, rightAngle, leftAngle, true);
    shape.lineTo(cx - halfSlot, totalH);
  }
  shape.lineTo(0, totalH);
  shape.closePath();

  const mesh = extrudeFlatOnBed(shape, p.depth, makePartMaterial(COLORS.v1));
  group.add(mesh);
  centerAndGround(group);
  return group;
}

/**
 * V2: Untertisch-J-Kanal (modulares Segment mit 2 echten Montagebohrungen).
 */
export function buildV2JChannel(p: V2JChannelParams): THREE.Group {
  const group = new THREE.Group();
  group.name = 'V2_Untertisch_J_Kanal';
  const mat = makePartMaterial(COLORS.v2);
  const t = p.wallThickness;
  const flangeW = Math.min(p.innerDepth + t, Math.max(30, p.innerDepth * 0.82));
  const depthOut = p.innerDepth + t * 2;

  // Main L+front lip body without top flange
  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(0, 0);
  bodyShape.lineTo(depthOut, 0);
  bodyShape.lineTo(depthOut, p.frontLipHeight);
  bodyShape.lineTo(depthOut - t, p.frontLipHeight);
  bodyShape.lineTo(depthOut - t, t);
  bodyShape.lineTo(t, t);
  bodyShape.lineTo(t, p.backHeight);
  bodyShape.lineTo(0, p.backHeight);
  bodyShape.closePath();
  group.add(extrudeFlatOnBed(bodyShape, p.length, mat));

  // Top mounting flange with 2 real through-holes
  const flangeShape = new THREE.Shape();
  flangeShape.moveTo(t, 0);
  flangeShape.lineTo(flangeW, 0);
  flangeShape.lineTo(flangeW, p.length);
  flangeShape.lineTo(t, p.length);
  flangeShape.closePath();

  const holeX = t + (flangeW - t) * 0.52;
  const holeR = p.screwHoleDiameter / 2;
  for (const frac of [0.28, 0.72]) {
    const hole = new THREE.Path();
    hole.absarc(holeX, p.length * frac, holeR, 0, Math.PI * 2, true);
    flangeShape.holes.push(hole);
  }
  const flangeGeo = new THREE.ExtrudeGeometry(flangeShape, {
    depth: t,
    bevelEnabled: false,
    curveSegments: 20,
  });
  // Rotate so shape Y -> world Y (length), extrusion depth -> world -Z (thickness)
  const flangeMesh = new THREE.Mesh(flangeGeo, mat);
  flangeMesh.position.set(0, 0, -p.backHeight);
  flangeMesh.castShadow = true;
  flangeMesh.receiveShadow = true;
  group.add(flangeMesh);

  centerAndGround(group);
  return group;
}

/**
 * V3: Flacher Desktop-Kabelhalter mit offenen Kanälen & optionalen Schraublöchern.
 */
export function buildV3DesktopHolder(p: V3DesktopParams): THREE.Group {
  const group = new THREE.Group();
  group.name = 'V3_Desktop_Kabelhalter';
  const mat = makePartMaterial(COLORS.v3);

  const r = p.cableDiameter / 2;
  const slotW = Math.max(2.6, p.cableDiameter * 0.62);
  const pitch = p.cableDiameter + Math.max(7.2, r * 2.1);
  const sideTab = p.screwHoleDiameter > 0 ? Math.max(12, p.screwHoleDiameter + 8) : 6;
  const coreW = (p.cableCount - 1) * pitch + r * 2 + 10;
  const holeY = Math.min(p.height - r - 1.8, Math.max(r + 4, p.height * 0.58));

  const profile = new THREE.Shape();
  profile.moveTo(-coreW / 2, 0);
  profile.lineTo(coreW / 2, 0);
  profile.lineTo(coreW / 2, p.height);

  for (let i = p.cableCount - 1; i >= 0; i--) {
    const cx = -((p.cableCount - 1) * pitch) / 2 + i * pitch;
    const halfSlot = Math.min(slotW / 2, r * 0.85);
    const dy = Math.sqrt(Math.max(0.01, r * r - halfSlot * halfSlot));
    profile.lineTo(cx + halfSlot, p.height);
    profile.lineTo(cx + halfSlot, holeY + dy);
    profile.absarc(cx, holeY, r, Math.atan2(dy, halfSlot), Math.atan2(dy, -halfSlot), true);
    profile.lineTo(cx - halfSlot, p.height);
  }
  profile.lineTo(-coreW / 2, p.height);
  profile.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(profile, {
    depth: p.depth,
    bevelEnabled: false,
    curveSegments: 24,
  });
  bodyGeo.translate(0, 0, -p.depth / 2);
  const bodyMesh = new THREE.Mesh(bodyGeo, mat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  group.add(bodyMesh);

  // Side tabs (with optional real screw holes through Y)
  for (const side of [-1, 1] as const) {
    const tab = new THREE.Shape();
    const x0 = side > 0 ? coreW / 2 : -coreW / 2 - sideTab;
    const x1 = x0 + sideTab;
    tab.moveTo(x0, -p.depth / 2);
    tab.lineTo(x1, -p.depth / 2);
    tab.lineTo(x1, p.depth / 2);
    tab.lineTo(x0, p.depth / 2);
    tab.closePath();

    if (p.screwHoleDiameter > 0) {
      const hole = new THREE.Path();
      hole.absarc((x0 + x1) / 2, 0, p.screwHoleDiameter / 2, 0, Math.PI * 2, true);
      tab.holes.push(hole);
    }
    const tabMesh = extrudeFlatOnBed(tab, p.height, mat);
    group.add(tabMesh);
  }

  centerAndGround(group);
  return group;
}

/**
 * V4: Stabiler Untertisch-Kabelhaken (auf der Seite liegend, 2 echte Bohrungen).
 */
export function buildV4CableHook(p: V4HookParams): THREE.Group {
  const group = new THREE.Group();
  group.name = 'V4_Untertisch_Kabelhaken';
  const mat = makePartMaterial(COLORS.v4);

  const t = p.wallThickness;
  const hookW = p.innerWidth + t * 2;
  const hookH = p.innerHeight + t * 2;
  const baseLen = Math.max(hookW + 6, 48);
  const lipH = Math.max(14, Math.min(hookH - t * 2 - 8, p.innerHeight * 0.55 + t));

  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(0, 0);
  bodyShape.lineTo(hookW, 0);
  bodyShape.lineTo(hookW, lipH);
  bodyShape.lineTo(hookW - t, lipH);
  bodyShape.lineTo(hookW - t, t);
  bodyShape.lineTo(t, t);
  bodyShape.lineTo(t, hookH);
  bodyShape.lineTo(0, hookH);
  bodyShape.closePath();
  group.add(extrudeFlatOnBed(bodyShape, p.depth, mat));

  // Mounting base with 2 real through-holes
  const baseShape = new THREE.Shape();
  baseShape.moveTo(t, 0);
  baseShape.lineTo(baseLen, 0);
  baseShape.lineTo(baseLen, p.depth);
  baseShape.lineTo(t, p.depth);
  baseShape.closePath();

  const holeR = p.screwHoleDiameter / 2;
  const span = baseLen - t;
  for (const frac of [0.36, 0.74]) {
    const hole = new THREE.Path();
    hole.absarc(t + span * frac, p.depth / 2, holeR, 0, Math.PI * 2, true);
    baseShape.holes.push(hole);
  }
  const baseGeo = new THREE.ExtrudeGeometry(baseShape, {
    depth: t,
    bevelEnabled: false,
    curveSegments: 20,
  });
  const baseMesh = new THREE.Mesh(baseGeo, mat);
  baseMesh.position.set(0, 0, -hookH);
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  group.add(baseMesh);

  centerAndGround(group);
  return group;
}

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

    // Arrange cleanly in 4 quadrants on the reference grid
    v1.position.set(-58, v1.position.y, -58);
    v2.position.set(58, v2.position.y, -58);
    v3.position.set(-55, v3.position.y, 58);
    v4.position.set(58, v4.position.y, 58);
    partsGroup.add(v1, v2, v3, v4);
  } else if (viewMode === 'v1') {
    partsGroup.add(buildV1Clip(params.v1));
  } else if (viewMode === 'v2') {
    partsGroup.add(buildV2JChannel(params.v2));
  } else if (viewMode === 'v3') {
    partsGroup.add(buildV3DesktopHolder(params.v3));
  } else {
    partsGroup.add(buildV4CableHook(params.v4));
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
