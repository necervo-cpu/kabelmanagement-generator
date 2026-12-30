import * as THREE from 'three';

export interface RoundedPoint {
  x: number;
  y: number;
  r?: number;
}

export interface StripRect {
  axis: 'x' | 'y' | 'z';
  value: number;
  minA: number;
  maxA: number;
  minB: number;
  maxB: number;
}

export interface MergePart {
  geo: THREE.BufferGeometry;
  strip?: StripRect[];
}

export function makePartMaterial(color: number): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.48,
    metalness: 0.08,
  });
}

export function extrudeFlatOnBed(
  shape: THREE.Shape,
  heightY: number,
): THREE.BufferGeometry {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: heightY,
    steps: 1,
    bevelEnabled: false,
    curveSegments: 24,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

export function centerAndGround(obj: THREE.Object3D): THREE.Vector3 {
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
 * Computes tangent-arc corner segments for a vertex `curr` between `prev` and `next`.
 * Clamps radius automatically to avoid self-intersection on short edges.
 */
function cornerArc(
  prev: RoundedPoint,
  curr: RoundedPoint,
  next: RoundedPoint,
  segments = 8,
): Array<{ x: number; y: number }> {
  const rReq = curr.r ?? 0;
  if (rReq <= 0.01) return [{ x: curr.x, y: curr.y }];

  const v1x = prev.x - curr.x;
  const v1y = prev.y - curr.y;
  const v2x = next.x - curr.x;
  const v2y = next.y - curr.y;
  const len1 = Math.hypot(v1x, v1y);
  const len2 = Math.hypot(v2x, v2y);
  if (len1 < 1e-4 || len2 < 1e-4) return [{ x: curr.x, y: curr.y }];

  const u1x = v1x / len1;
  const u1y = v1y / len1;
  const u2x = v2x / len2;
  const u2y = v2y / len2;

  const dot = Math.max(-0.9999, Math.min(0.9999, u1x * u2x + u1y * u2y));
  const angle = Math.acos(dot);
  if (angle < 1e-3 || Math.abs(Math.PI - angle) < 1e-3) {
    return [{ x: curr.x, y: curr.y }];
  }

  const tanHalf = Math.tan(angle / 2);
  const maxOffset = Math.min(len1, len2) * 0.45;
  const maxR = maxOffset * tanHalf;
  const r = Math.min(rReq, maxR);
  if (r <= 0.05) return [{ x: curr.x, y: curr.y }];

  const dist = r / tanHalf;
  const p1x = curr.x + u1x * dist;
  const p1y = curr.y + u1y * dist;
  const p2x = curr.x + u2x * dist;
  const p2y = curr.y + u2y * dist;

  // Bisector direction toward arc center
  let bx = u1x + u2x;
  let by = u1y + u2y;
  const bLen = Math.hypot(bx, by);
  if (bLen < 1e-5) return [{ x: curr.x, y: curr.y }];
  bx /= bLen;
  by /= bLen;

  const centerDist = r / Math.sin(angle / 2);
  const cx = curr.x + bx * centerDist;
  const cy = curr.y + by * centerDist;

  const a1 = Math.atan2(p1y - cy, p1x - cx);
  let a2 = Math.atan2(p2y - cy, p2x - cx);
  let da = a2 - a1;
  while (da > Math.PI) da -= Math.PI * 2;
  while (da < -Math.PI) da += Math.PI * 2;

  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const a = a1 + da * t;
    pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
  }
  return pts;
}

/**
 * Generates vertices along a polyline with rounded interior corners.
 */
export function roundedPolyline(
  points: RoundedPoint[],
  closed: boolean,
  segments = 8,
): Array<{ x: number; y: number }> {
  const n = points.length;
  const out: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < n; i++) {
    const curr = points[i];
    if (!closed && (i === 0 || i === n - 1)) {
      out.push({ x: curr.x, y: curr.y });
      continue;
    }
    const prev = points[(i - 1 + n) % n];
    const next = points[(i + 1) % n];
    out.push(...cornerArc(prev, curr, next, segments));
  }
  return out;
}

export function buildRoundedPolygonShape(points: RoundedPoint[], segments = 8): THREE.Shape {
  const pts = roundedPolyline(points, true, segments);
  const shape = new THREE.Shape();
  if (pts.length === 0) return shape;
  shape.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    shape.lineTo(pts[i].x, pts[i].y);
  }
  shape.closePath();
  return shape;
}

/**
 * Appends a printable keyhole cable slot with a 0.78×d snap opening
 * and a 45° lead-in chamfer funnel at the top edge.
 */
export function appendKeyholeSlot(
  shape: THREE.Shape,
  cx: number,
  holeY: number,
  topY: number,
  cableDiameter: number,
  direction: 'rtl' | 'ltr',
): void {
  const r = cableDiameter / 2;
  const slotW = Math.max(3.0, cableDiameter * 0.78);
  const halfSlot = Math.min(slotW / 2, r * 0.88);
  const dy = Math.sqrt(Math.max(0.01, r * r - halfSlot * halfSlot));
  const throatY = holeY + dy;

  // 45° lead-in funnel capped by remaining throat depth
  const availDepth = Math.max(0, topY - throatY);
  const funnel = Math.min(1.2, availDepth * 0.6);

  if (direction === 'rtl') {
    // Tracing top edge from right (+x) to left (-x), circle interior goes clockwise
    shape.lineTo(cx + halfSlot + funnel, topY);
    if (funnel > 0.05) {
      shape.lineTo(cx + halfSlot, topY - funnel);
    }
    shape.lineTo(cx + halfSlot, throatY);
    const rightAngle = Math.atan2(dy, halfSlot);
    const leftAngle = Math.atan2(dy, -halfSlot);
    shape.absarc(cx, holeY, r, rightAngle, leftAngle, true);
    if (funnel > 0.05) {
      shape.lineTo(cx - halfSlot, topY - funnel);
    }
    shape.lineTo(cx - halfSlot - funnel, topY);
  } else {
    // Tracing top edge from left (-x) to right (+x)
    shape.lineTo(cx - halfSlot - funnel, topY);
    if (funnel > 0.05) {
      shape.lineTo(cx - halfSlot, topY - funnel);
    }
    shape.lineTo(cx - halfSlot, throatY);
    const leftAngle = Math.atan2(dy, -halfSlot);
    const rightAngle = Math.atan2(dy, halfSlot);
    shape.absarc(cx, holeY, r, leftAngle, rightAngle, false);
    if (funnel > 0.05) {
      shape.lineTo(cx + halfSlot, topY - funnel);
    }
    shape.lineTo(cx + halfSlot + funnel, topY);
  }
}

/**
 * Returns the maximum horizontal extent from the center of a keyhole slot including its funnel.
 */
export function keyholeHalfOuterWidth(holeY: number, topY: number, cableDiameter: number): number {
  const r = cableDiameter / 2;
  const slotW = Math.max(3.0, cableDiameter * 0.78);
  const halfSlot = Math.min(slotW / 2, r * 0.88);
  const dy = Math.sqrt(Math.max(0.01, r * r - halfSlot * halfSlot));
  const availDepth = Math.max(0, topY - (holeY + dy));
  const funnel = Math.min(1.2, availDepth * 0.6);
  return halfSlot + funnel;
}

/**
 * Creates a 45° self-supporting teardrop hole path oriented along +Y (which maps to Z-up print height
 * for side-printed V2/V4 flanges). Clockwise winding for THREE.Shape holes.
 */
export function createTeardropHolePath(
  cx: number,
  cy: number,
  radius: number,
  segments = 24,
): THREE.Path {
  const path = new THREE.Path();
  // Tangent points at ±45° from +Y axis (angles 45° and 135° in standard math coords)
  const aRight = Math.PI / 4;
  const tipY = cy + radius * Math.SQRT2;
  const txRight = cx + radius * Math.cos(aRight);
  const tyRight = cy + radius * Math.sin(aRight);

  path.moveTo(cx, tipY);
  path.lineTo(txRight, tyRight);
  // Go clockwise from 45° all the way down around bottom to 135° (angle span = -270°)
  for (let i = 1; i <= segments; i++) {
    const a = aRight - ((3 * Math.PI) / 2) * (i / segments);
    path.lineTo(cx + radius * Math.cos(a), cy + radius * Math.sin(a));
  }
  path.closePath();
  return path;
}

function getOtherCoords(
  axis: 'x' | 'y' | 'z',
  x: number,
  y: number,
  z: number,
): [number, number, number] {
  if (axis === 'x') return [x, y, z];
  if (axis === 'y') return [y, x, z];
  return [z, x, y];
}

function isTriangleInsideStripRect(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  cx: number,
  cy: number,
  cz: number,
  rect: StripRect,
  eps = 1e-3,
): boolean {
  const [av, aa, ab] = getOtherCoords(rect.axis, ax, ay, az);
  const [bv, ba, bb] = getOtherCoords(rect.axis, bx, by, bz);
  const [cv, ca, cb] = getOtherCoords(rect.axis, cx, cy, cz);

  if (Math.abs(av - rect.value) > eps) return false;
  if (Math.abs(bv - rect.value) > eps) return false;
  if (Math.abs(cv - rect.value) > eps) return false;

  const inside = (a: number, b: number) =>
    a >= rect.minA - eps && a <= rect.maxA + eps && b >= rect.minB - eps && b <= rect.maxB + eps;

  return inside(aa, ab) && inside(ba, bb) && inside(ca, cb);
}

/**
 * Removes coplanar interface triangles along matching rectangular seams and merges parts
 * into one single watertight non-indexed BufferGeometry.
 */
export function stripCoplanarRectAndMerge(parts: MergePart[]): THREE.BufferGeometry {
  const keptPositions: number[] = [];

  for (const part of parts) {
    const nonIndexed = part.geo.index ? part.geo.toNonIndexed() : part.geo;
    const pos = nonIndexed.getAttribute('position');
    const strips = part.strip ?? [];

    for (let i = 0; i + 2 < pos.count; i += 3) {
      const ax = pos.getX(i);
      const ay = pos.getY(i);
      const az = pos.getZ(i);
      const bx = pos.getX(i + 1);
      const by = pos.getY(i + 1);
      const bz = pos.getZ(i + 1);
      const cx = pos.getX(i + 2);
      const cy = pos.getY(i + 2);
      const cz = pos.getZ(i + 2);

      let shouldDrop = false;
      for (const rect of strips) {
        if (isTriangleInsideStripRect(ax, ay, az, bx, by, bz, cx, cy, cz, rect)) {
          shouldDrop = true;
          break;
        }
      }
      if (!shouldDrop) {
        keptPositions.push(ax, ay, az, bx, by, bz, cx, cy, cz);
      }
    }

    if (nonIndexed !== part.geo) {
      nonIndexed.dispose();
    }
    part.geo.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(keptPositions, 3));
  merged.computeVertexNormals();
  return merged;
}

export interface FlangeHoleSpec {
  cx: number;
  cy: number;
  radius: number;
  teardrop?: boolean;
}

function sampleHoleRing(
  spec: FlangeHoleSpec,
  radius: number,
  segments = 24,
): THREE.Vector2[] {
  const pts: THREE.Vector2[] = [];
  if (spec.teardrop) {
    const aRight = Math.PI / 4;
    pts.push(new THREE.Vector2(spec.cx, spec.cy + radius * Math.SQRT2));
    pts.push(new THREE.Vector2(spec.cx + radius * Math.cos(aRight), spec.cy + radius * Math.sin(aRight)));
    for (let i = 1; i <= segments; i++) {
      const a = aRight - ((3 * Math.PI) / 2) * (i / segments);
      pts.push(new THREE.Vector2(spec.cx + radius * Math.cos(a), spec.cy + radius * Math.sin(a)));
    }
    return pts;
  }
  for (let i = 0; i < segments; i++) {
    const a = -(i / segments) * Math.PI * 2;
    pts.push(new THREE.Vector2(spec.cx + radius * Math.cos(a), spec.cy + radius * Math.sin(a)));
  }
  return pts;
}

function pushTri(
  out: number[],
  ax: number, ay: number, az: number,
  bx: number, by: number, bz: number,
  cx: number, cy: number, cz: number,
): void {
  out.push(ax, ay, az, bx, by, bz, cx, cy, cz);
}

function pushQuad(
  out: number[],
  ax: number, ay: number, az: number,
  bx: number, by: number, bz: number,
  cx: number, cy: number, cz: number,
  dx: number, dy: number, dz: number,
): void {
  pushTri(out, ax, ay, az, bx, by, bz, cx, cy, cz);
  pushTri(out, ax, ay, az, cx, cy, cz, dx, dy, dz);
}

/**
 * Builds a watertight mounting flange lying in XY extruded along Z in [0, thickness].
 * Supports round or +Y-oriented 45° teardrop through-holes and optional true 90° countersinks
 * on the screw-head face (z = thickness).
 */
export function buildFlangeWithHoles(
  outerPts: Array<{ x: number; y: number }>,
  thickness: number,
  holes: FlangeHoleSpec[],
  countersink: boolean,
  segments = 24,
): THREE.BufferGeometry {
  if (!countersink || holes.length === 0) {
    const shape = new THREE.Shape();
    shape.moveTo(outerPts[0].x, outerPts[0].y);
    for (let i = 1; i < outerPts.length; i++) {
      shape.lineTo(outerPts[i].x, outerPts[i].y);
    }
    shape.closePath();
    for (const h of holes) {
      if (h.teardrop) {
        shape.holes.push(createTeardropHolePath(h.cx, h.cy, h.radius, segments));
      } else {
        const p = new THREE.Path();
        p.absarc(h.cx, h.cy, h.radius, 0, Math.PI * 2, true);
        shape.holes.push(p);
      }
    }
    return new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      steps: 1,
      bevelEnabled: false,
      curveSegments: segments,
    });
  }

  const contour = outerPts.map((p) => new THREE.Vector2(p.x, p.y));
  const holeData = holes.map((h) => {
    const csDepth = Math.min(thickness * 0.55, h.radius * 0.85);
    return {
      inner: sampleHoleRing(h, h.radius, segments),
      outer: sampleHoleRing(h, h.radius + csDepth, segments),
      zMid: thickness - csDepth,
    };
  });

  const positions: number[] = [];

  // Back cap at z = 0 (normals -Z)
  const backVerts = [...contour, ...holeData.flatMap((h) => h.inner)];
  const backTris = THREE.ShapeUtils.triangulateShape(
    contour,
    holeData.map((h) => h.inner),
  );
  for (const [a, b, c] of backTris) {
    const va = backVerts[a];
    const vb = backVerts[b];
    const vc = backVerts[c];
    pushTri(positions, va.x, va.y, 0, vc.x, vc.y, 0, vb.x, vb.y, 0);
  }

  // Front cap at z = thickness (normals +Z, widened for countersinks)
  const frontVerts = [...contour, ...holeData.flatMap((h) => h.outer)];
  const frontTris = THREE.ShapeUtils.triangulateShape(
    contour,
    holeData.map((h) => h.outer),
  );
  for (const [a, b, c] of frontTris) {
    const va = frontVerts[a];
    const vb = frontVerts[b];
    const vc = frontVerts[c];
    pushTri(positions, va.x, va.y, thickness, vb.x, vb.y, thickness, vc.x, vc.y, thickness);
  }

  // Outer perimeter wall (contour is CCW -> outward normals)
  for (let i = 0; i < contour.length; i++) {
    const p0 = contour[i];
    const p1 = contour[(i + 1) % contour.length];
    pushQuad(positions, p0.x, p0.y, 0, p1.x, p1.y, 0, p1.x, p1.y, thickness, p0.x, p0.y, thickness);
  }

  // Hole straight barrel + 90° conical countersink chamfer (rings are CW)
  for (const h of holeData) {
    const m = h.inner.length;
    for (let i = 0; i < m; i++) {
      const next = (i + 1) % m;
      const in0 = h.inner[i];
      const in1 = h.inner[next];
      const out0 = h.outer[i];
      const out1 = h.outer[next];
      pushQuad(positions, in0.x, in0.y, 0, in1.x, in1.y, 0, in1.x, in1.y, h.zMid, in0.x, in0.y, h.zMid);
      pushQuad(positions, in0.x, in0.y, h.zMid, in1.x, in1.y, h.zMid, out1.x, out1.y, thickness, out0.x, out0.y, thickness);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}
