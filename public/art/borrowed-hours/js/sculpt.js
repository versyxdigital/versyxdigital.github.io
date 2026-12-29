import * as THREE from 'three';

/**
 * High-resolution procedural organic & architectural geometry sculpting utilities.
 * Uses Rotation-Minimizing (Bishop) frames along smooth 3D Catmull-Rom curves so
 * limbs, torso, clothing drapes, cables, flame ribbons and ergonomic chairs loft cleanly
 * with continuous, form-following UVs and zero twisting artifacts.
 */

const _tmpV = new THREE.Vector3();
const _tmpN = new THREE.Vector3();
const _tmpB = new THREE.Vector3();
const _tmpT = new THREE.Vector3();
const _tmpQ = new THREE.Quaternion();

/**
 * Compute rotation-minimizing frames (T, N, B) along a curve to avoid Frenet flip artifacts.
 */
export function computeBishopFrames(curve, steps, initialNormal = null) {
  const points = [];
  const tangents = [];
  const normals = [];
  const binormals = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    points.push(curve.getPoint(t));
    tangents.push(curve.getTangent(t).normalize());
  }

  // Pick a stable starting normal perpendicular to tangents[0]
  let n0;
  if (initialNormal) {
    n0 = initialNormal.clone().addScaledVector(tangents[0], -initialNormal.dot(tangents[0]));
    if (n0.lengthSq() < 1e-5) n0 = null;
    else n0.normalize();
  }
  if (!n0) {
    const ref = Math.abs(tangents[0].y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    n0 = new THREE.Vector3().crossVectors(ref, tangents[0]).normalize();
  }

  normals.push(n0);
  binormals.push(new THREE.Vector3().crossVectors(tangents[0], n0).normalize());

  for (let i = 1; i <= steps; i++) {
    const prevT = tangents[i - 1];
    const currT = tangents[i];
    _tmpQ.setFromUnitVectors(prevT, currT);
    const nextN = normals[i - 1].clone().applyQuaternion(_tmpQ);
    // Re-orthogonalize cleanly
    nextN.addScaledVector(currT, -nextN.dot(currT)).normalize();
    normals.push(nextN);
    binormals.push(new THREE.Vector3().crossVectors(currT, nextN).normalize());
  }

  return { points, tangents, normals, binormals };
}

/**
 * Loft an organic closed-ring mesh along a 3D curve using a custom parametric cross-section function:
 *   profileFn(t, theta) => { rN, rB, offsetN, offsetB, offsetT }
 * where N and B are the local Bishop normal and binormal axes.
 * Supports optional anatomical / garment fold sculpting and clean domed caps.
 */
export function createSculptedLoft({
  points,
  lengthSegments = 48,
  radialSegments = 32,
  initialNormal = null,
  profileFn,
  capStart = true,
  capEnd = true,
  capStartDepth = 0.0,
  capEndDepth = 0.0,
  uvRepeatU = 1.0,
  uvRepeatV = 1.0,
  closed = false,
}) {
  const curve = new THREE.CatmullRomCurve3(
    points.map((p) => (p instanceof THREE.Vector3 ? p : new THREE.Vector3(p[0], p[1], p[2]))),
    closed,
    'centripetal',
    0.5,
  );
  const frames = computeBishopFrames(curve, lengthSegments, initialNormal);

  const positions = [];
  const uvs = [];
  const indices = [];

  const ringStride = radialSegments + 1;

  for (let i = 0; i <= lengthSegments; i++) {
    const t = i / lengthSegments;
    const center = frames.points[i];
    const T = frames.tangents[i];
    const N = frames.normals[i];
    const B = frames.binormals[i];

    for (let j = 0; j <= radialSegments; j++) {
      const u = j / radialSegments;
      const theta = u * Math.PI * 2;
      const res = profileFn(t, theta, center, T, N, B);

      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const localN = (res.offsetN || 0) + cosT * res.rN;
      const localB = (res.offsetB || 0) + sinT * res.rB;
      const localT = res.offsetT || 0;

      const x = center.x + N.x * localN + B.x * localB + T.x * localT;
      const y = center.y + N.y * localN + B.y * localB + T.y * localT;
      const z = center.z + N.z * localN + B.z * localB + T.z * localT;

      positions.push(x, y, z);
      uvs.push(u * uvRepeatU, t * uvRepeatV);
    }
  }

  for (let i = 0; i < lengthSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * ringStride + j;
      const b = (i + 1) * ringStride + j;
      const c = (i + 1) * ringStride + (j + 1);
      const d = i * ringStride + (j + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  if (capStart && !closed) {
    const centerIdx = positions.length / 3;
    const c0 = frames.points[0].clone().addScaledVector(frames.tangents[0], -capStartDepth);
    positions.push(c0.x, c0.y, c0.z);
    uvs.push(0.5, 0.0);
    for (let j = 0; j < radialSegments; j++) {
      indices.push(centerIdx, j, j + 1);
    }
  }

  if (capEnd && !closed) {
    const centerIdx = positions.length / 3;
    const c1 = frames.points[lengthSegments].clone().addScaledVector(frames.tangents[lengthSegments], capEndDepth);
    positions.push(c1.x, c1.y, c1.z);
    uvs.push(0.5, uvRepeatV);
    const base = lengthSegments * ringStride;
    for (let j = 0; j < radialSegments; j++) {
      indices.push(centerIdx, base + j + 1, base + j);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Create a curved sculpted ribbon/sheet along a 3D curve (used for burning paper sheets,
 * flame tongues, receipt paper, draped cloth strips, and coffee steam).
 */
export function createSculptedRibbon({
  points,
  lengthSegments = 36,
  widthSegments = 8,
  initialNormal = null,
  widthFn = () => 0.15,
  curlFn = () => 0.0,
  twistFn = () => 0.0,
}) {
  const curve = new THREE.CatmullRomCurve3(
    points.map((p) => (p instanceof THREE.Vector3 ? p : new THREE.Vector3(p[0], p[1], p[2]))),
    false,
    'centripetal',
    0.5,
  );
  const frames = computeBishopFrames(curve, lengthSegments, initialNormal);

  const positions = [];
  const uvs = [];
  const indices = [];
  const rowStride = widthSegments + 1;

  for (let i = 0; i <= lengthSegments; i++) {
    const t = i / lengthSegments;
    const center = frames.points[i];
    const T = frames.tangents[i];
    const N0 = frames.normals[i];
    const B0 = frames.binormals[i];

    const twist = twistFn(t);
    const c = Math.cos(twist);
    const s = Math.sin(twist);

    _tmpN.set(N0.x * c + B0.x * s, N0.y * c + B0.y * s, N0.z * c + B0.z * s);
    _tmpB.set(-N0.x * s + B0.x * c, -N0.y * s + B0.y * c, -N0.z * s + B0.z * c);

    const halfW = widthFn(t) * 0.5;
    for (let j = 0; j <= widthSegments; j++) {
      const u = j / widthSegments; // 0..1 across width
      const sOff = (u - 0.5) * 2.0; // -1..1
      const wPos = sOff * halfW;
      const arch = curlFn(t, sOff);

      _tmpV.copy(center).addScaledVector(_tmpN, wPos).addScaledVector(_tmpB, arch);
      positions.push(_tmpV.x, _tmpV.y, _tmpV.z);
      uvs.push(u, t);
    }
  }

  for (let i = 0; i < lengthSegments; i++) {
    for (let j = 0; j < widthSegments; j++) {
      const a = i * rowStride + j;
      const b = (i + 1) * rowStride + j;
      const c = (i + 1) * rowStride + (j + 1);
      const d = i * rowStride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Create a smooth beveled rounded box (for vintage CRTs, desk slab, keyboard chassis, clock, books).
 */
export function createBeveledBox(width, height, depth, radius = 0.025, smoothness = 3) {
  const shape = new THREE.Shape();
  const r = Math.min(radius, width * 0.45, height * 0.45);
  const w = width - 2 * r;
  const h = height - 2 * r;
  const x = -width * 0.5;
  const y = -height * 0.5;

  shape.moveTo(x + r, y);
  shape.lineTo(x + r + w, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + r);
  shape.lineTo(x + width, y + r + h);
  shape.quadraticCurveTo(x + width, y + height, x + r + w, y + height);
  shape.lineTo(x + r, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + r + h);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);

  const bevel = Math.min(radius * 0.85, depth * 0.4);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.002, depth - bevel * 2),
    bevelEnabled: true,
    bevelSegments: smoothness,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments: smoothness * 2,
  });
  geom.center();
  geom.computeVertexNormals();
  return geom;
}

/**
 * Create a genuine curved CRT spherical glass screen mesh with normalized 0..1 UVs.
 */
export function createCurvedCRTScreen(width, height, bulge = 0.032, segX = 24, segY = 20) {
  const geom = new THREE.PlaneGeometry(width, height, segX, segY);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const nx = x / (width * 0.5);
    const ny = y / (height * 0.5);
    const r2 = nx * nx + ny * ny;
    const z = Math.max(0, 1.0 - r2 * 0.52) * bulge;
    pos.setZ(i, z);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

/**
 * Create a helical coiled cord (for mechanical keyboard aviator cable or lamp springs).
 */
export function createCoiledCable(start, end, { turns = 26, coilRadius = 0.014, wireRadius = 0.0042, sag = 0.03 } = {}) {
  const pts = [];
  const totalSamples = turns * 10;
  const dir = new THREE.Vector3().subVectors(end, start);
  const len = dir.length();
  const T = dir.clone().normalize();
  const ref = Math.abs(T.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const N = new THREE.Vector3().crossVectors(ref, T).normalize();
  const B = new THREE.Vector3().crossVectors(T, N).normalize();

  for (let i = 0; i <= totalSamples; i++) {
    const t = i / totalSamples;
    const angle = t * turns * Math.PI * 2;
    const env = Math.sin(t * Math.PI); // Smooth straight leads at ends
    const r = coilRadius * Math.min(1, env * 5.0);
    const p = new THREE.Vector3().lerpVectors(start, end, t);
    p.y -= Math.sin(t * Math.PI) * sag * len;
    p.addScaledVector(N, Math.cos(angle) * r);
    p.addScaledVector(B, Math.sin(angle) * r);
    pts.push(p);
  }

  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, Math.min(260, totalSamples), wireRadius, 7, false);
}

/**
 * Create a faceted origami-like crumpled paper ball geometry.
 */
export function createCrumpledPaper(radius = 0.045, seed = 1.0) {
  const geom = new THREE.IcosahedronGeometry(radius, 1);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const h = Math.sin(vx * 73.1 + seed * 11.7) * Math.cos(vy * 61.3 + seed * 5.3) * Math.sin(vz * 89.7 + seed * 3.1);
    const scale = 0.72 + Math.abs(h) * 0.56;
    pos.setXYZ(i, vx * scale, vy * scale * 0.86, vz * scale);
  }
  pos.needsUpdate = true;
  const nonIndexed = geom.toNonIndexed();
  geom.dispose();
  nonIndexed.computeVertexNormals();
  return nonIndexed;
}

/**
 * Create a subtle hash-based deterministic PRNG so every run renders the exact gallery composition.
 */
export function createRng(seed = 347) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
