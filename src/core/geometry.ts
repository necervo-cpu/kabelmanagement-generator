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
import {
  appendKeyholeSlot,
  buildRoundedPolygonShape,
  centerAndGround,
  createTeardropHolePath,
  extrudeFlatOnBed,
  keyholeHalfOuterWidth,
  makePartMaterial,
  roundedPolyline,
  stripCoplanarRectAndMerge,
} from './geometryHelpers';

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

/**
 * V1: Tischkanten-Clip (C-Klemme mit symmetrisch zentrierten Kabelaufnahmen,
 * Einführfase, leichtem Klemmtaper und verrundeten Kanten; flach auf Druckbett).
 */
export function buildV1Clip(p: V1ClipParams): THREE.Group {
  const group = new THREE.Group();
  group.name = 'V1_Tischkanten_Clip';

  const t = p.wallThickness;
  const r = p.cableDiameter / 2;
  const pitch = p.cableDiameter + Math.max(4.6, t * 1.15);
  const railH = Math.max(12.5, p.cableDiameter + 7.2);
  const totalH = t + p.deskThickness + railH;
  const holeY = t + p.deskThickness + railH - r - 2.1;

  const slotOuterHalf = keyholeHalfOuterWidth(holeY, totalH, p.cableDiameter);
  const outerCornerR = 3.0;
  const edgePad = Math.max(7, slotOuterHalf + outerCornerR + 1.2);
  const topLen = Math.max(44, edgePad * 2 + (p.cableCount - 1) * pitch);
  const bottomLen = Math.min(topLen - 4, Math.max(32, p.deskThickness + 14));

  // Slight inward clamp taper (0.5 mm tighter at tip) + chamfered lead-in lip
  const clampTaper = Math.min(0.5, p.deskThickness * 0.04);
  const leadInLen = Math.min(2.2, Math.max(1.2, t * 0.45));
  const rootRelief = 0.4; // slight clearance so sharp desk corners seat flush
  const tipTopY = t + clampTaper;
  const leadStartX = Math.max(t + 6, bottomLen - leadInLen);

  // Build base outer contour up to top-right corner
  const mainPoly = roundedPolyline(
    [
      { x: 0, y: 0, r: outerCornerR },
      { x: bottomLen, y: 0, r: Math.min(2.5, t * 0.6) },
      { x: bottomLen, y: Math.max(0.8, tipTopY - 1.4), r: 0.6 },
      { x: leadStartX, y: tipTopY, r: 0.6 },
      { x: t, y: t - rootRelief, r: Math.min(1.5, t * 0.45) },
      { x: t, y: t + p.deskThickness + rootRelief * 0.4, r: Math.min(1.5, t * 0.45) },
      { x: topLen, y: t + p.deskThickness, r: Math.min(2.0, t * 0.5) },
      { x: topLen, y: totalH, r: outerCornerR },
    ],
    false,
    8,
  );

  // Top-left corner rounded cleanly
  const topLeftPts = roundedPolyline(
    [
      { x: topLen - outerCornerR, y: totalH },
      { x: 0, y: totalH, r: outerCornerR },
      { x: 0, y: outerCornerR },
    ],
    false,
    8,
  );

  const shape = new THREE.Shape();
  shape.moveTo(mainPoly[0].x, mainPoly[0].y);
  for (let i = 1; i < mainPoly.length; i++) {
    shape.lineTo(mainPoly[i].x, mainPoly[i].y);
  }

  // Symmetrically center keyhole slots along topLen
  const firstCenterX = topLen / 2 + ((p.cableCount - 1) * pitch) / 2;
  for (let i = 0; i < p.cableCount; i++) {
    const cx = firstCenterX - i * pitch;
    appendKeyholeSlot(shape, cx, holeY, totalH, p.cableDiameter, 'rtl');
  }

  // Continue through rounded top-left corner and close back to start
  for (let i = 1; i < topLeftPts.length - 1; i++) {
    shape.lineTo(topLeftPts[i].x, topLeftPts[i].y);
  }
  shape.closePath();

  const geo = extrudeFlatOnBed(shape, p.depth);
  const mesh = new THREE.Mesh(geo, makePartMaterial(COLORS.v1));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  centerAndGround(group);
  return group;
}

/**
 * V2: Untertisch-J-Kanal mit Außenflansch (0°-Schraubendreher-Zugang),
 * selbsttragenden Teardrop-Bohrungen, verrundetem J-Profil und watertight Single-Mesh.
 */
export function buildV2JChannel(p: V2JChannelParams): THREE.Group {
  const group = new THREE.Group();
  group.name = 'V2_Untertisch_J_Kanal';
  const mat = makePartMaterial(COLORS.v2);

  const t = p.wallThickness;
  const flangeT = Math.max(4, t);
  const flangeOut = Math.max(20, p.screwHoleDiameter * 3.5 + 4);
  const depthOut = p.innerDepth + t * 2;
  const innerR = Math.min(4.0, p.innerDepth * 0.25);
  const outerR = Math.min(3.0, t * 0.85);
  const lipR = t / 2;

  // J-profile with flat vertical back face at x = 0 split cleanly at y = backHeight - flangeT
  const bodyPoly = roundedPolyline(
    [
      { x: 0, y: p.backHeight },
      { x: 0, y: p.backHeight - flangeT },
      { x: 0, y: 0, r: outerR },
      { x: depthOut, y: 0, r: outerR },
      { x: depthOut, y: p.frontLipHeight - lipR, r: 0 },
    ],
    false,
    8,
  );

  const innerPoly = roundedPolyline(
    [
      { x: depthOut - t, y: p.frontLipHeight - lipR, r: 0 },
      { x: depthOut - t, y: t, r: innerR },
      { x: t, y: t, r: innerR },
      { x: t, y: p.backHeight },
    ],
    false,
    8,
  );

  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(bodyPoly[0].x, bodyPoly[0].y);
  for (let i = 1; i < bodyPoly.length; i++) {
    bodyShape.lineTo(bodyPoly[i].x, bodyPoly[i].y);
  }
  // Semicircular top edge on front lip (anti-chafe)
  bodyShape.absarc(depthOut - t / 2, p.frontLipHeight - lipR, lipR, 0, Math.PI, false);
  for (let i = 1; i < innerPoly.length; i++) {
    bodyShape.lineTo(innerPoly[i].x, innerPoly[i].y);
  }
  bodyShape.closePath();

  const bodyGeo = extrudeFlatOnBed(bodyShape, p.length);

  // Outer mounting flange behind back wall (x in [-flangeOut, 0]), flush at desktop underside (z = -backHeight)
  const flangeShape = buildRoundedPolygonShape(
    [
      { x: -flangeOut, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: p.length },
      { x: -flangeOut, y: p.length, r: 3.5 },
    ],
    8,
  );

  const holeX = -flangeOut / 2;
  const holeR = p.screwHoleDiameter / 2;
  for (const frac of [0.25, 0.75]) {
    flangeShape.holes.push(createTeardropHolePath(holeX, p.length * frac, holeR));
  }

  // Extrude flange along +Z from -backHeight to -backHeight + flangeT (flush with top of back wall)
  const flangeGeo = new THREE.ExtrudeGeometry(flangeShape, {
    depth: flangeT,
    steps: 1,
    bevelEnabled: false,
    curveSegments: 24,
  });
  flangeGeo.translate(0, 0, -p.backHeight);

  const seamStrip = [
    {
      axis: 'x' as const,
      value: 0,
      minA: 0,
      maxA: p.length,
      minB: -p.backHeight,
      maxB: -p.backHeight + flangeT,
    },
  ];
  const mergedGeo = stripCoplanarRectAndMerge([
    { geo: bodyGeo, strip: seamStrip },
    { geo: flangeGeo, strip: seamStrip },
  ]);

  const mesh = new THREE.Mesh(mergedGeo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  centerAndGround(group);
  return group;
}

/**
 * V3: Flacher Desktop-Kabelhalter mit 0.78×d Keyhole-Kanälen, Einführtrichtern
 * und optionalen flachen Schraublaschen (4 mm hoch, watertight Single-Mesh).
 */
export function buildV3DesktopHolder(p: V3DesktopParams): THREE.Group {
  const group = new THREE.Group();
  group.name = 'V3_Desktop_Kabelhalter';
  const mat = makePartMaterial(COLORS.v3);

  const r = p.cableDiameter / 2;
  const pitch = p.cableDiameter + Math.max(7.2, r * 2.1);
  const topCornerR = Math.min(2.5, p.height * 0.25);
  const holeY = Math.min(p.height - r - 1.8, Math.max(r + 3.0, p.height * 0.58));
  const slotOuterHalf = keyholeHalfOuterWidth(holeY, p.height, p.cableDiameter);
  const minSideMargin = Math.max(5.0, slotOuterHalf - r + topCornerR + 1.0);
  const coreW = (p.cableCount - 1) * pitch + r * 2 + minSideMargin * 2;
  const hasTabs = p.screwHoleDiameter > 0;
  const tabH = 4.0;

  // Build body profile with explicit seam vertices at y = tabH when mounting tabs are present
  const profile = new THREE.Shape();
  profile.moveTo(-coreW / 2, 0);
  profile.lineTo(coreW / 2, 0);
  if (hasTabs) {
    profile.lineTo(coreW / 2, tabH);
  }

  const trPts = roundedPolyline(
    [
      { x: coreW / 2, y: hasTabs ? tabH : 0 },
      { x: coreW / 2, y: p.height, r: topCornerR },
      { x: coreW / 2 - topCornerR - 0.5, y: p.height },
    ],
    false,
    8,
  );
  for (let i = 1; i < trPts.length - 1; i++) {
    profile.lineTo(trPts[i].x, trPts[i].y);
  }

  for (let i = p.cableCount - 1; i >= 0; i--) {
    const cx = -((p.cableCount - 1) * pitch) / 2 + i * pitch;
    appendKeyholeSlot(profile, cx, holeY, p.height, p.cableDiameter, 'rtl');
  }

  const tlPts = roundedPolyline(
    [
      { x: -coreW / 2 + topCornerR + 0.5, y: p.height },
      { x: -coreW / 2, y: p.height, r: topCornerR },
      { x: -coreW / 2, y: hasTabs ? tabH : 0 },
    ],
    false,
    8,
  );
  for (let i = 1; i < tlPts.length; i++) {
    profile.lineTo(tlPts[i].x, tlPts[i].y);
  }
  profile.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(profile, {
    depth: p.depth,
    steps: 1,
    bevelEnabled: false,
    curveSegments: 24,
  });
  bodyGeo.translate(0, 0, -p.depth / 2);

  if (!hasTabs) {
    const mesh = new THREE.Mesh(bodyGeo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    centerAndGround(group);
    return group;
  }

  const sideTab = Math.max(16, p.screwHoleDiameter + 12);
  const tabOuterR = Math.min(3.5, p.depth * 0.25);

  const rightTabShape = buildRoundedPolygonShape(
    [
      { x: coreW / 2, y: -p.depth / 2 },
      { x: coreW / 2 + sideTab, y: -p.depth / 2, r: tabOuterR },
      { x: coreW / 2 + sideTab, y: p.depth / 2, r: tabOuterR },
      { x: coreW / 2, y: p.depth / 2 },
    ],
    8,
  );
  const rHole = new THREE.Path();
  rHole.absarc(coreW / 2 + sideTab / 2, 0, p.screwHoleDiameter / 2, 0, Math.PI * 2, true);
  rightTabShape.holes.push(rHole);
  const rightTabGeo = extrudeFlatOnBed(rightTabShape, tabH);

  const leftTabShape = buildRoundedPolygonShape(
    [
      { x: -coreW / 2 - sideTab, y: -p.depth / 2, r: tabOuterR },
      { x: -coreW / 2, y: -p.depth / 2 },
      { x: -coreW / 2, y: p.depth / 2 },
      { x: -coreW / 2 - sideTab, y: p.depth / 2, r: tabOuterR },
    ],
    8,
  );
  const lHole = new THREE.Path();
  lHole.absarc(-coreW / 2 - sideTab / 2, 0, p.screwHoleDiameter / 2, 0, Math.PI * 2, true);
  leftTabShape.holes.push(lHole);
  const leftTabGeo = extrudeFlatOnBed(leftTabShape, tabH);

  const rightStrip = {
    axis: 'x' as const,
    value: coreW / 2,
    minA: 0,
    maxA: tabH,
    minB: -p.depth / 2,
    maxB: p.depth / 2,
  };
  const leftStrip = {
    axis: 'x' as const,
    value: -coreW / 2,
    minA: 0,
    maxA: tabH,
    minB: -p.depth / 2,
    maxB: p.depth / 2,
  };

  const mergedGeo = stripCoplanarRectAndMerge([
    { geo: bodyGeo, strip: [rightStrip, leftStrip] },
    { geo: rightTabGeo, strip: [rightStrip] },
    { geo: leftTabGeo, strip: [leftStrip] },
  ]);

  const mesh = new THREE.Mesh(mergedGeo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  centerAndGround(group);
  return group;
}

/**
 * V4: Stabiler Untertisch-Kabelhaken mit Außenflansch (0°-Schraubendreher-Zugang,
 * 2 selbsttragende Teardrop-Bohrungen entlang X), verrundetem C-/J-Profil und watertight Single-Mesh.
 */
export function buildV4CableHook(p: V4HookParams): THREE.Group {
  const group = new THREE.Group();
  group.name = 'V4_Untertisch_Kabelhaken';
  const mat = makePartMaterial(COLORS.v4);

  const t = p.wallThickness;
  const flangeT = t;
  const hookW = p.innerWidth + t * 2;
  const hookH = p.innerHeight + t * 2;
  const lipH = Math.max(14, Math.min(hookH - t * 2 - 6, p.innerHeight * 0.55 + t));
  const innerR = Math.min(4.0, p.innerWidth * 0.2);
  const outerR = Math.min(3.0, t * 0.75);
  const lipR = t / 2;

  const bodyPoly = roundedPolyline(
    [
      { x: 0, y: hookH },
      { x: 0, y: hookH - flangeT },
      { x: 0, y: 0, r: outerR },
      { x: hookW, y: 0, r: outerR },
      { x: hookW, y: lipH - lipR, r: 0 },
    ],
    false,
    8,
  );

  const innerPoly = roundedPolyline(
    [
      { x: hookW - t, y: lipH - lipR, r: 0 },
      { x: hookW - t, y: t, r: innerR },
      { x: t, y: t, r: innerR },
      { x: t, y: hookH },
    ],
    false,
    8,
  );

  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(bodyPoly[0].x, bodyPoly[0].y);
  for (let i = 1; i < bodyPoly.length; i++) {
    bodyShape.lineTo(bodyPoly[i].x, bodyPoly[i].y);
  }
  bodyShape.absarc(hookW - t / 2, lipH - lipR, lipR, 0, Math.PI, false);
  for (let i = 1; i < innerPoly.length; i++) {
    bodyShape.lineTo(innerPoly[i].x, innerPoly[i].y);
  }
  bodyShape.closePath();

  const bodyGeo = extrudeFlatOnBed(bodyShape, p.depth);

  // Outer mounting flange behind back wall (x in [-flangeOut, 0]), two holes side-by-side along X
  const flangeOut = Math.max(30, p.screwHoleDiameter * 4.5 + 8);
  const baseShape = buildRoundedPolygonShape(
    [
      { x: -flangeOut, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: p.depth },
      { x: -flangeOut, y: p.depth, r: 3.5 },
    ],
    8,
  );

  const holeR = p.screwHoleDiameter / 2;
  for (const frac of [0.28, 0.72]) {
    baseShape.holes.push(createTeardropHolePath(-flangeOut * frac, p.depth / 2, holeR));
  }

  const baseGeo = new THREE.ExtrudeGeometry(baseShape, {
    depth: flangeT,
    steps: 1,
    bevelEnabled: false,
    curveSegments: 24,
  });
  baseGeo.translate(0, 0, -hookH);

  const seamStrip = [
    {
      axis: 'x' as const,
      value: 0,
      minA: 0,
      maxA: p.depth,
      minB: -hookH,
      maxB: -hookH + flangeT,
    },
  ];
  const mergedGeo = stripCoplanarRectAndMerge([
    { geo: bodyGeo, strip: seamStrip },
    { geo: baseGeo, strip: seamStrip },
  ]);

  const mesh = new THREE.Mesh(mergedGeo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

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
    v1.position.set(-62, v1.position.y, -60);
    v2.position.set(60, v2.position.y, -60);
    v3.position.set(-56, v3.position.y, 60);
    v4.position.set(60, v4.position.y, 60);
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
