import * as THREE from 'three';
import type {
  V2JChannelParams,
  V4HookParams,
  V5PowerBrickParams,
  V6PowerStripParams,
} from './params';
import {
  buildFlangeWithHoles,
  centerAndGround,
  extrudeFlatOnBed,
  makePartMaterial,
  roundedPolyline,
  stripCoplanarRectAndMerge,
  type MergePart,
  type StripRect,
} from './geometryHelpers';

const COLORS = {
  v2: 0x3fa3a8,
  v4: 0x6ea85e,
  v5: 0x4f8ef7,
  v6: 0xe07b9a,
} as const;

/**
 * V2: Untertisch-J-Kanal mit Außenflansch (0°-Schraubendreher-Zugang),
 * selbsttragenden Teardrop-Bohrungen (optional 90°-Senkung) und optionalen
 * Kabel-Auslässen in der Vorderlippe. Watertight Single-Mesh.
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
  const hasNotches = p.cableNotches > 0 && p.length >= 40;
  const baseLipH = Math.min(p.frontLipHeight - lipR - 2, Math.max(t + 3, 9));

  const bodyTopLipY = hasNotches ? baseLipH : p.frontLipHeight - lipR;
  const bodyPoly = roundedPolyline(
    [
      { x: 0, y: p.backHeight },
      { x: 0, y: p.backHeight - flangeT },
      { x: 0, y: 0, r: outerR },
      { x: depthOut, y: 0, r: outerR },
      { x: depthOut, y: bodyTopLipY, r: 0 },
    ],
    false,
    8,
  );
  const innerPoly = roundedPolyline(
    [
      { x: depthOut - t, y: bodyTopLipY, r: 0 },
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
  if (!hasNotches) {
    bodyShape.absarc(depthOut - t / 2, p.frontLipHeight - lipR, lipR, 0, Math.PI, false);
  } else {
    bodyShape.lineTo(depthOut - t, baseLipH);
  }
  for (let i = 1; i < innerPoly.length; i++) {
    bodyShape.lineTo(innerPoly[i].x, innerPoly[i].y);
  }
  bodyShape.closePath();

  const mergeParts: MergePart[] = [];

  if (!hasNotches) {
    const bodyGeo = extrudeFlatOnBed(bodyShape, p.length);
    mergeParts.push({
      geo: bodyGeo,
      strip: [
        {
          axis: 'x',
          value: 0,
          minA: 0,
          maxA: p.length,
          minB: -p.backHeight,
          maxB: -p.backHeight + flangeT,
        },
      ],
    });
  } else {
    // Build body as matching (2*n + 1) base slices (pier + gap) so every shared vertex aligns 1:1
    const notchCount = p.cableNotches;
    const notchW = Math.min(14, (p.length / (notchCount + 1)) * 0.45);
    const totalNotchW = notchCount * notchW;
    const segLen = (p.length - totalNotchW) / (notchCount + 1);

    const pierShape = new THREE.Shape();
    pierShape.moveTo(depthOut - t, baseLipH);
    pierShape.lineTo(depthOut, baseLipH);
    pierShape.lineTo(depthOut, p.frontLipHeight - lipR);
    pierShape.absarc(depthOut - t / 2, p.frontLipHeight - lipR, lipR, 0, Math.PI, false);
    pierShape.closePath();

    // Ordered intervals along Y (print height)
    const intervals: Array<{ y0: number; y1: number; isPier: boolean }> = [];
    let yCursor = 0;
    for (let i = 0; i <= notchCount; i++) {
      const y0 = yCursor;
      const y1 = i === notchCount ? p.length : y0 + segLen;
      intervals.push({ y0, y1, isPier: true });
      if (i < notchCount) {
        intervals.push({ y0: y1, y1: y1 + notchW, isPier: false });
      }
      yCursor = y1 + notchW;
    }

    for (let i = 0; i < intervals.length; i++) {
      const seg = intervals[i];
      const baseGeo = extrudeFlatOnBed(bodyShape, seg.y1 - seg.y0);
      baseGeo.translate(0, seg.y0, 0);

      const strips: StripRect[] = [
        {
          axis: 'x',
          value: 0,
          minA: seg.y0,
          maxA: seg.y1,
          minB: -p.backHeight,
          maxB: -p.backHeight + flangeT,
        },
      ];
      // Remove internal shared Y-caps between adjacent slices (all share identical bodyShape)
      if (i > 0) {
        strips.push({ axis: 'y', value: seg.y0, minA: -1, maxA: depthOut + 1, minB: -p.backHeight - 1, maxB: 1 });
      }
      if (i < intervals.length - 1) {
        strips.push({ axis: 'y', value: seg.y1, minA: -1, maxA: depthOut + 1, minB: -p.backHeight - 1, maxB: 1 });
      }
      if (seg.isPier) {
        strips.push({ axis: 'z', value: -baseLipH, minA: depthOut - t, maxA: depthOut, minB: seg.y0, maxB: seg.y1 });
        const pierGeo = extrudeFlatOnBed(pierShape, seg.y1 - seg.y0);
        pierGeo.translate(0, seg.y0, 0);
        mergeParts.push({
          geo: pierGeo,
          strip: [{ axis: 'z', value: -baseLipH, minA: depthOut - t, maxA: depthOut, minB: seg.y0, maxB: seg.y1 }],
        });
      }
      mergeParts.push({ geo: baseGeo, strip: strips });
    }
  }

  // Build outer mounting flange; match Y-split vertices on x = 0 when notched so zero T-junctions remain
  const flangeOuter: Array<{ x: number; y: number }> = [
    { x: -flangeOut, y: 0 },
    { x: 0, y: 0 },
  ];
  if (hasNotches) {
    const notchCount = p.cableNotches;
    const notchW = Math.min(14, (p.length / (notchCount + 1)) * 0.45);
    const segLen = (p.length - notchCount * notchW) / (notchCount + 1);
    let yCursor = 0;
    for (let i = 0; i < notchCount; i++) {
      yCursor += segLen;
      flangeOuter.push({ x: 0, y: yCursor });
      yCursor += notchW;
      flangeOuter.push({ x: 0, y: yCursor });
    }
  }
  const flangeTopPts = roundedPolyline(
    [
      { x: 0, y: p.length },
      { x: -flangeOut, y: p.length, r: 3.5 },
      { x: -flangeOut, y: 0 },
    ],
    false,
    8,
  );
  for (let i = 0; i < flangeTopPts.length - 1; i++) {
    flangeOuter.push(flangeTopPts[i]);
  }
  const holeX = -flangeOut / 2;
  const flangeGeo = buildFlangeWithHoles(
    flangeOuter,
    flangeT,
    [
      { cx: holeX, cy: p.length * 0.25, radius: p.screwHoleDiameter / 2, teardrop: true },
      { cx: holeX, cy: p.length * 0.75, radius: p.screwHoleDiameter / 2, teardrop: true },
    ],
    p.countersink >= 1,
  );
  flangeGeo.translate(0, 0, -p.backHeight);

  mergeParts.push({
    geo: flangeGeo,
    strip: [
      {
        axis: 'x',
        value: 0,
        minA: 0,
        maxA: p.length,
        minB: -p.backHeight,
        maxB: -p.backHeight + flangeT,
      },
    ],
  });

  const mergedGeo = stripCoplanarRectAndMerge(mergeParts);
  const mesh = new THREE.Mesh(mergedGeo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  centerAndGround(group);
  return group;
}

/**
 * V4: Stabiler Untertisch-Kabelhaken mit Außenflansch (0°-Schraubendreher-Zugang,
 * 2 selbsttragende Teardrop-Bohrungen entlang X, optional 90°-Senkung) und optionalem
 * Mittelsteg für 2 getrennte Kabelkammern. Watertight Single-Mesh.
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

  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(bodyPoly[0].x, bodyPoly[0].y);
  for (let i = 1; i < bodyPoly.length; i++) {
    bodyShape.lineTo(bodyPoly[i].x, bodyPoly[i].y);
  }
  bodyShape.absarc(hookW - t / 2, lipH - lipR, lipR, 0, Math.PI, false);

  if (p.divider >= 1) {
    const divW = Math.max(3, Math.min(5, t * 0.65));
    const divR = divW / 2;
    const divCenterX = t + p.innerWidth / 2;
    const divTopY = t + Math.max(10, p.innerHeight * 0.62);
    const smallR = Math.min(2.0, (p.innerWidth - divW) * 0.14);

    const rightLeg = roundedPolyline(
      [
        { x: hookW - t, y: lipH - lipR },
        { x: hookW - t, y: t, r: smallR },
        { x: divCenterX + divW / 2, y: t, r: smallR },
        { x: divCenterX + divW / 2, y: divTopY - divR },
      ],
      false,
      6,
    );
    for (let i = 1; i < rightLeg.length; i++) {
      bodyShape.lineTo(rightLeg[i].x, rightLeg[i].y);
    }
    bodyShape.absarc(divCenterX, divTopY - divR, divR, 0, Math.PI, false);
    const leftLeg = roundedPolyline(
      [
        { x: divCenterX - divW / 2, y: divTopY - divR },
        { x: divCenterX - divW / 2, y: t, r: smallR },
        { x: t, y: t, r: smallR },
        { x: t, y: hookH },
      ],
      false,
      6,
    );
    for (let i = 1; i < leftLeg.length; i++) {
      bodyShape.lineTo(leftLeg[i].x, leftLeg[i].y);
    }
  } else {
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
    for (let i = 1; i < innerPoly.length; i++) {
      bodyShape.lineTo(innerPoly[i].x, innerPoly[i].y);
    }
  }
  bodyShape.closePath();

  const bodyGeo = extrudeFlatOnBed(bodyShape, p.depth);

  const flangeOut = Math.max(30, p.screwHoleDiameter * 4.5 + 8);
  const baseOuter = roundedPolyline(
    [
      { x: -flangeOut, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: p.depth },
      { x: -flangeOut, y: p.depth, r: 3.5 },
    ],
    true,
    8,
  );
  const baseGeo = buildFlangeWithHoles(
    baseOuter,
    flangeT,
    [
      { cx: -flangeOut * 0.28, cy: p.depth / 2, radius: p.screwHoleDiameter / 2, teardrop: true },
      { cx: -flangeOut * 0.72, cy: p.depth / 2, radius: p.screwHoleDiameter / 2, teardrop: true },
    ],
    p.countersink >= 1,
  );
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

function buildUBracketMesh(
  innerWidth: number,
  innerHeight: number,
  depth: number,
  t: number,
  screwHoleDiameter: number,
  countersink: boolean,
  color: number,
): THREE.Mesh {
  const outerW = innerWidth + t * 2;
  const outerH = innerHeight + t;
  const innerR = Math.min(3.5, innerWidth * 0.15, innerHeight * 0.2);
  const outerR = Math.min(3.0, t * 0.75);
  const flangeOut = Math.max(18, screwHoleDiameter * 3.2 + 4);

  const bodyPoly = roundedPolyline(
    [
      { x: 0, y: outerH },
      { x: 0, y: outerH - t },
      { x: 0, y: 0, r: outerR },
      { x: outerW, y: 0, r: outerR },
      { x: outerW, y: outerH - t },
      { x: outerW, y: outerH },
      { x: outerW - t, y: outerH },
      { x: outerW - t, y: t, r: innerR },
      { x: t, y: t, r: innerR },
      { x: t, y: outerH },
    ],
    true,
    8,
  );
  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(bodyPoly[0].x, bodyPoly[0].y);
  for (let i = 1; i < bodyPoly.length; i++) {
    bodyShape.lineTo(bodyPoly[i].x, bodyPoly[i].y);
  }
  bodyShape.closePath();

  const bodyGeo = extrudeFlatOnBed(bodyShape, depth);

  const leftOuter = roundedPolyline(
    [
      { x: -flangeOut, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: depth },
      { x: -flangeOut, y: depth, r: 3.5 },
    ],
    true,
    8,
  );
  const leftFlange = buildFlangeWithHoles(
    leftOuter,
    t,
    [{ cx: -flangeOut / 2, cy: depth / 2, radius: screwHoleDiameter / 2, teardrop: true }],
    countersink,
  );
  leftFlange.translate(0, 0, -outerH);

  const rightOuter = roundedPolyline(
    [
      { x: outerW, y: 0 },
      { x: outerW + flangeOut, y: 0 },
      { x: outerW + flangeOut, y: depth, r: 3.5 },
      { x: outerW, y: depth },
    ],
    true,
    8,
  );
  const rightFlange = buildFlangeWithHoles(
    rightOuter,
    t,
    [{ cx: outerW + flangeOut / 2, cy: depth / 2, radius: screwHoleDiameter / 2, teardrop: true }],
    countersink,
  );
  rightFlange.translate(0, 0, -outerH);

  const leftStrip = {
    axis: 'x' as const,
    value: 0,
    minA: 0,
    maxA: depth,
    minB: -outerH,
    maxB: -outerH + t,
  };
  const rightStrip = {
    axis: 'x' as const,
    value: outerW,
    minA: 0,
    maxA: depth,
    minB: -outerH,
    maxB: -outerH + t,
  };

  const mergedGeo = stripCoplanarRectAndMerge([
    { geo: bodyGeo, strip: [leftStrip, rightStrip] },
    { geo: leftFlange, strip: [leftStrip] },
    { geo: rightFlange, strip: [rightStrip] },
  ]);

  const mesh = new THREE.Mesh(mergedGeo, makePartMaterial(color));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * V5: Untertisch-Netzteilhalter (U-Bügel mit symmetrischen Außenflanschen).
 */
export function buildV5PowerBrickHolder(p: V5PowerBrickParams): THREE.Group {
  const group = new THREE.Group();
  group.name = 'V5_Netzteilhalter';
  group.add(
    buildUBracketMesh(
      p.innerWidth,
      p.innerHeight,
      p.depth,
      p.wallThickness,
      p.screwHoleDiameter,
      p.countersink >= 1,
      COLORS.v5,
    ),
  );
  centerAndGround(group);
  return group;
}

/**
 * V6: Steckdosenleisten-Halter (2er-Set symmetrischer Haltebügel).
 */
export function buildV6PowerStripMount(p: V6PowerStripParams): THREE.Group {
  const group = new THREE.Group();
  group.name = 'V6_Steckdosenhalter_Set';
  const bracketA = buildUBracketMesh(
    p.stripWidth,
    p.stripHeight,
    p.depth,
    p.wallThickness,
    p.screwHoleDiameter,
    p.countersink >= 1,
    COLORS.v6,
  );
  const bracketB = buildUBracketMesh(
    p.stripWidth,
    p.stripHeight,
    p.depth,
    p.wallThickness,
    p.screwHoleDiameter,
    p.countersink >= 1,
    COLORS.v6,
  );
  const gap = p.stripHeight + p.wallThickness + 10;
  bracketA.position.set(0, 0, -gap / 2);
  bracketB.position.set(0, 0, gap / 2);
  group.add(bracketA, bracketB);
  centerAndGround(group);
  return group;
}
