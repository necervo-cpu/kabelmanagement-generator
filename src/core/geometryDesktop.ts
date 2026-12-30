import * as THREE from 'three';
import type { V1ClipParams, V3DesktopParams, V7GrommetParams } from './params';
import {
  appendKeyholeSlot,
  buildFlangeWithHoles,
  centerAndGround,
  extrudeFlatOnBed,
  keyholeHalfOuterWidth,
  makePartMaterial,
  roundedPolyline,
  stripCoplanarRectAndMerge,
} from './geometryHelpers';

const COLORS = {
  v1: 0xd96b52,
  v3: 0xdda83c,
  v7: 0x9b7ed9,
} as const;

/**
 * V1: Tischkanten-Clip (C-Klemme mit symmetrisch zentrierten Kabelaufnahmen,
 * Pad-Zugabe, Einführfase, leichtem Klemmtaper und verrundeten Kanten; flach auf Druckbett).
 */
export function buildV1Clip(p: V1ClipParams): THREE.Group {
  const group = new THREE.Group();
  group.name = 'V1_Tischkanten_Clip';

  const t = p.wallThickness;
  const effectiveDesk = p.deskThickness + p.padAllowance;
  const r = p.cableDiameter / 2;
  const pitch = p.cableDiameter + Math.max(4.6, t * 1.15);
  const railH = Math.max(12.5, p.cableDiameter + 7.2);
  const totalH = t + effectiveDesk + railH;
  const holeY = t + effectiveDesk + railH - r - 2.1;

  const slotOuterHalf = keyholeHalfOuterWidth(holeY, totalH, p.cableDiameter);
  const outerCornerR = 3.0;
  const edgePad = Math.max(7, slotOuterHalf + outerCornerR + 1.2);
  const topLen = Math.max(44, edgePad * 2 + (p.cableCount - 1) * pitch);
  const bottomLen = Math.min(topLen - 4, Math.max(32, effectiveDesk + 14));

  const clampTaper = Math.min(0.5, effectiveDesk * 0.04);
  const leadInLen = Math.min(2.2, Math.max(1.2, t * 0.45));
  const rootRelief = 0.4;
  const tipTopY = t + clampTaper;
  const leadStartX = Math.max(t + 6, bottomLen - leadInLen);

  const mainPoly = roundedPolyline(
    [
      { x: 0, y: 0, r: outerCornerR },
      { x: bottomLen, y: 0, r: Math.min(2.5, t * 0.6) },
      { x: bottomLen, y: Math.max(0.8, tipTopY - 1.4), r: 0.6 },
      { x: leadStartX, y: tipTopY, r: 0.6 },
      { x: t, y: t - rootRelief, r: Math.min(1.5, t * 0.45) },
      { x: t, y: t + effectiveDesk + rootRelief * 0.4, r: Math.min(1.5, t * 0.45) },
      { x: topLen, y: t + effectiveDesk, r: Math.min(2.0, t * 0.5) },
      { x: topLen, y: totalH, r: outerCornerR },
    ],
    false,
    8,
  );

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

  const firstCenterX = topLen / 2 + ((p.cableCount - 1) * pitch) / 2;
  for (let i = 0; i < p.cableCount; i++) {
    const cx = firstCenterX - i * pitch;
    appendKeyholeSlot(shape, cx, holeY, totalH, p.cableDiameter, 'rtl');
  }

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
 * V3: Flacher Desktop-Kabelhalter mit 0.78×d Keyhole-Kanälen, Einführtrichtern
 * und optionalen flachen Schraublaschen (mit optionaler 90°-Senkung, watertight Single-Mesh).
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
  const useCountersink = hasTabs && p.countersink >= 1;
  const tabH = useCountersink ? Math.max(4.5, p.screwHoleDiameter * 0.65 + 2.0) : 4.0;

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

  const rightOuter = roundedPolyline(
    [
      { x: coreW / 2, y: -p.depth / 2 },
      { x: coreW / 2 + sideTab, y: -p.depth / 2, r: tabOuterR },
      { x: coreW / 2 + sideTab, y: p.depth / 2, r: tabOuterR },
      { x: coreW / 2, y: p.depth / 2 },
    ],
    true,
    8,
  );
  const rightTabGeo = buildFlangeWithHoles(
    rightOuter,
    tabH,
    [{ cx: coreW / 2 + sideTab / 2, cy: 0, radius: p.screwHoleDiameter / 2 }],
    useCountersink,
  );
  rightTabGeo.rotateX(-Math.PI / 2);

  const leftOuter = roundedPolyline(
    [
      { x: -coreW / 2 - sideTab, y: -p.depth / 2, r: tabOuterR },
      { x: -coreW / 2, y: -p.depth / 2 },
      { x: -coreW / 2, y: p.depth / 2 },
      { x: -coreW / 2 - sideTab, y: p.depth / 2, r: tabOuterR },
    ],
    true,
    8,
  );
  const leftTabGeo = buildFlangeWithHoles(
    leftOuter,
    tabH,
    [{ cx: -coreW / 2 - sideTab / 2, cy: 0, radius: p.screwHoleDiameter / 2 }],
    useCountersink,
  );
  leftTabGeo.rotateX(-Math.PI / 2);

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
 * V7: Parametrischer Kabeldurchlass (runde Tisch-Tülle), auf dem Kopf auf dem oberen
 * Zierrand stehend (Z = 0, support-frei). Offener C-Schlitz für Stecker, 1 watertight Mesh.
 */
export function buildV7DeskGrommet(p: V7GrommetParams): THREE.Group {
  const group = new THREE.Group();
  group.name = 'V7_Kabeldurchlass_Tuelle';

  const rShaft = p.holeDiameter / 2 - 0.3;
  const rInner = Math.max(8, rShaft - p.wallThickness);
  const rFlange = p.holeDiameter / 2 + p.flangeWidth;
  const flangeH = 3.0;
  const totalH = flangeH + p.deskThickness;
  const chamfer = Math.min(1.0, p.wallThickness * 0.35);

  const halfSlotAngle = Math.asin(Math.min(0.88, p.cableSlotWidth / (2 * rInner)));
  const startAngle = halfSlotAngle;
  const endAngle = Math.PI * 2 - halfSlotAngle;
  const segs = 56;

  // Closed CCW cross-section in (radius, y) rotated around Y axis
  const profile: Array<[number, number]> = [
    [rInner, 0],
    [rFlange, 0],
    [rFlange, flangeH - 0.6],
    [rFlange - 0.6, flangeH],
    [rShaft, flangeH],
    [rShaft, totalH - chamfer],
    [rShaft - chamfer, totalH],
    [rInner, totalH],
  ];

  const m = profile.length;
  const positions: number[] = [];

  const ringPoint = (rad: number, y: number, ang: number): [number, number, number] => [
    Math.cos(ang) * rad,
    y,
    Math.sin(ang) * rad,
  ];

  const pushTri = (a: [number, number, number], b: [number, number, number], c: [number, number, number]) => {
    positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  };

  for (let s = 0; s < segs; s++) {
    const a0 = startAngle + ((endAngle - startAngle) * s) / segs;
    const a1 = startAngle + ((endAngle - startAngle) * (s + 1)) / segs;
    for (let i = 0; i < m; i++) {
      const next = (i + 1) % m;
      const p00 = ringPoint(profile[i][0], profile[i][1], a0);
      const p10 = ringPoint(profile[next][0], profile[next][1], a0);
      const p11 = ringPoint(profile[next][0], profile[next][1], a1);
      const p01 = ringPoint(profile[i][0], profile[i][1], a1);
      // Outward winding around swept C-ring
      pushTri(p00, p11, p01);
      pushTri(p00, p10, p11);
    }
  }

  // Cap both slot ends cleanly (profile is a simple 2D polygon in r,y)
  const capShape = profile.map(([r, y]) => new THREE.Vector2(r, y));
  const capTris = THREE.ShapeUtils.triangulateShape(capShape, []);
  for (const [a, b, c] of capTris) {
    // Start end cap (at startAngle)
    const sa = ringPoint(profile[a][0], profile[a][1], startAngle);
    const sb = ringPoint(profile[b][0], profile[b][1], startAngle);
    const sc = ringPoint(profile[c][0], profile[c][1], startAngle);
    pushTri(sa, sc, sb);

    // End cap (at endAngle, reversed winding)
    const ea = ringPoint(profile[a][0], profile[a][1], endAngle);
    const eb = ringPoint(profile[b][0], profile[b][1], endAngle);
    const ec = ringPoint(profile[c][0], profile[c][1], endAngle);
    pushTri(ea, eb, ec);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, makePartMaterial(COLORS.v7));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  centerAndGround(group);
  return group;
}
