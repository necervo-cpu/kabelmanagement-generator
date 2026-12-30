import * as THREE from 'three';
import { VARIANT_LIST, type VariantKey } from './params';

interface Triangle {
  a: THREE.Vector3;
  b: THREE.Vector3;
  c: THREE.Vector3;
}

function isInsideBuildPlate(obj: THREE.Object3D): boolean {
  let curr: THREE.Object3D | null = obj;
  while (curr) {
    if (curr.userData.isBuildPlate === true) return true;
    curr = curr.parent;
  }
  return false;
}

/**
 * Exports all printable THREE.Mesh objects inside `root` into a binary STL buffer
 * (Y-up Three.js scene transformed to Z-up slicer space, grounded at Z = 0).
 */
export function exportGroupToBinarySTL(root: THREE.Object3D): ArrayBuffer {
  root.updateMatrixWorld(true);

  const yUpToZUp = new THREE.Matrix4().makeRotationX(Math.PI / 2);
  const triangles: Triangle[] = [];
  let minZ = Infinity;

  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (!obj.visible || isInsideBuildPlate(obj)) return;

    const geo = obj.geometry;
    if (!(geo instanceof THREE.BufferGeometry)) return;
    const pos = geo.getAttribute('position');
    if (!pos) return;

    const matrix = new THREE.Matrix4().multiplyMatrices(yUpToZUp, obj.matrixWorld);
    const index = geo.getIndex();
    const count = index ? index.count : pos.count;

    for (let i = 0; i + 2 < count; i += 3) {
      const ia = index ? index.getX(i) : i;
      const ib = index ? index.getX(i + 1) : i + 1;
      const ic = index ? index.getX(i + 2) : i + 2;

      const a = new THREE.Vector3(pos.getX(ia), pos.getY(ia), pos.getZ(ia)).applyMatrix4(matrix);
      const b = new THREE.Vector3(pos.getX(ib), pos.getY(ib), pos.getZ(ib)).applyMatrix4(matrix);
      const c = new THREE.Vector3(pos.getX(ic), pos.getY(ic), pos.getZ(ic)).applyMatrix4(matrix);

      if (a.z < minZ) minZ = a.z;
      if (b.z < minZ) minZ = b.z;
      if (c.z < minZ) minZ = c.z;
      triangles.push({ a, b, c });
    }
  });

  const shiftZ = Number.isFinite(minZ) ? -minZ : 0;
  const triCount = triangles.length;
  const buffer = new ArrayBuffer(84 + triCount * 50);
  const view = new DataView(buffer);

  const header = 'Kabelmanagement-Generator - mm';
  for (let i = 0; i < Math.min(80, header.length); i++) {
    view.setUint8(i, header.charCodeAt(i));
  }
  view.setUint32(80, triCount, true);

  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const normal = new THREE.Vector3();

  let offset = 84;
  for (const tri of triangles) {
    const az = tri.a.z + shiftZ;
    const bz = tri.b.z + shiftZ;
    const cz = tri.c.z + shiftZ;

    ab.set(tri.b.x - tri.a.x, tri.b.y - tri.a.y, bz - az);
    ac.set(tri.c.x - tri.a.x, tri.c.y - tri.a.y, cz - az);
    normal.crossVectors(ab, ac);
    const len = normal.length();
    if (len > 0) normal.divideScalar(len);

    view.setFloat32(offset, normal.x, true);
    view.setFloat32(offset + 4, normal.y, true);
    view.setFloat32(offset + 8, normal.z, true);

    view.setFloat32(offset + 12, tri.a.x, true);
    view.setFloat32(offset + 16, tri.a.y, true);
    view.setFloat32(offset + 20, az, true);

    view.setFloat32(offset + 24, tri.b.x, true);
    view.setFloat32(offset + 28, tri.b.y, true);
    view.setFloat32(offset + 32, bz, true);

    view.setFloat32(offset + 36, tri.c.x, true);
    view.setFloat32(offset + 40, tri.c.y, true);
    view.setFloat32(offset + 44, cz, true);

    view.setUint16(offset + 48, 0, true);
    offset += 50;
  }

  return buffer;
}

export function buildStlFilename(variantKey: VariantKey): string {
  const meta = VARIANT_LIST.find((v) => v.key === variantKey);
  const rawSlug = meta ? meta.fileSlug : 'modell';
  const safeSlug = rawSlug.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
  return `kabelmanagement-${safeSlug || 'modell'}.stl`;
}
