import * as THREE from 'three';
import { PALETTE } from './palette.js';
import { createBeveledBox, createSculptedLoft, createSculptedRibbon } from './sculpt.js';

/**
 * Refined central figure & contemporary ergonomic office chair:
 * - Dramatic 3/4 profile orientation exposing the full exhausted backward spine arch,
 *   tilted throat/jawline silhouette, lifeless hanging arm, and unobstructed Monitor 2 behind.
 * - Seamless raglan hoodie shoulders, draped hem concealing the hip crease, fine copperplate
 *   form-following engraving strokes, sculpted trainers with smooth dome toe-box & detailed laces,
 *   and articulated 5-finger hands.
 */
export function createCharacterAndChair(materials) {
  const root = new THREE.Group();
  // Positioned slightly right of center in dramatic 3/4 side profile so spine curve,
  // hanging arm, and all 4 desk CRTs read with gallery clarity!
  root.position.set(0.66, 0.0, 0.88);
  root.rotation.y = 1.08;

  // --- Fine copperplate engraving presets (crisp pen/burin scale, rich Carbon Black shadows!) ---
  const chairFrameMatOpts = {
    baseInk: PALETTE.electricBlue,
    shadowInk: PALETTE.deepViolet,
    highlightInk: PALETTE.boneWhite,
    rimInk: PALETTE.phosphorGreen,
    hatchScale: 84.0,
    hatchAngle: 0.32,
    hatchMode: 1.0,
    inkDensity: 0.84,
    crossWeight: 0.65,
    rimStrength: 0.85,
    curvatureBoost: 1.0,
    lightResponsiveness: 0.82,
  };

  const chairFabricMatOpts = {
    baseInk: PALETTE.electricBlue,
    shadowInk: PALETTE.deepViolet,
    highlightInk: PALETTE.amber,
    rimInk: PALETTE.electricBlue,
    hatchScale: 54.0,
    hatchAngle: 0.72,
    hatchMode: 0.0,
    inkDensity: 0.78,
    crossWeight: 0.92,
    rimStrength: 0.52,
    curvatureBoost: 0.85,
    lightResponsiveness: 0.74,
  };

  const hoodieMatOpts = {
    baseInk: PALETTE.electricBlue,
    shadowInk: PALETTE.deepViolet,
    highlightInk: PALETTE.amber,
    rimInk: PALETTE.hotMagenta,
    hatchScale: 46.0,
    hatchAngle: 0.22,
    hatchMode: 0.0,
    inkDensity: 1.08,
    crossWeight: 0.86,
    rimStrength: 0.88,
    curvatureBoost: 1.22,
    lightResponsiveness: 0.95,
  };

  const trouserMatOpts = {
    baseInk: PALETTE.electricBlue,
    shadowInk: PALETTE.deepViolet,
    highlightInk: PALETTE.boneWhite,
    rimInk: PALETTE.electricBlue,
    hatchScale: 44.0,
    hatchAngle: 0.16,
    hatchMode: 0.0,
    inkDensity: 0.94,
    crossWeight: 0.88,
    rimStrength: 0.74,
    curvatureBoost: 1.15,
    lightResponsiveness: 0.72,
  };

  const skinMatOpts = {
    baseInk: PALETTE.boneWhite,
    shadowInk: PALETTE.deepViolet,
    highlightInk: PALETTE.amber,
    rimInk: PALETTE.hotMagenta,
    hatchScale: 58.0,
    hatchAngle: 0.28,
    hatchMode: 0.0,
    inkDensity: 1.14,
    crossWeight: 0.58,
    rimStrength: 0.90,
    curvatureBoost: 1.0,
    lightResponsiveness: 1.02,
  };

  const sneakerUpperMatOpts = {
    baseInk: PALETTE.electricBlue,
    shadowInk: PALETTE.deepViolet,
    highlightInk: PALETTE.boneWhite,
    rimInk: PALETTE.phosphorGreen,
    hatchScale: 54.0,
    hatchAngle: 0.3,
    hatchMode: 0.0,
    inkDensity: 1.02,
    crossWeight: 0.75,
    rimStrength: 0.80,
    curvatureBoost: 1.05,
    lightResponsiveness: 0.76,
  };

  const sneakerSoleMatOpts = {
    baseInk: PALETTE.boneWhite,
    shadowInk: PALETTE.deepViolet,
    highlightInk: PALETTE.boneWhite,
    rimInk: PALETTE.phosphorGreen,
    hatchScale: 86.0,
    hatchAngle: 0.0,
    hatchMode: 1.0,
    inkDensity: 1.24,
    crossWeight: 0.42,
    rimStrength: 0.72,
    curvatureBoost: 1.0,
    lightResponsiveness: 0.62,
    emissiveLift: 0.10,
  };

  const sneakerAccentMatOpts = {
    baseInk: PALETTE.hotMagenta,
    shadowInk: PALETTE.deepViolet,
    highlightInk: PALETTE.amber,
    rimInk: PALETTE.hotMagenta,
    hatchScale: 78.0,
    hatchAngle: 0.4,
    hatchMode: 1.0,
    inkDensity: 1.22,
    crossWeight: 0.4,
    rimStrength: 0.9,
    curvatureBoost: 0.8,
    lightResponsiveness: 0.6,
    emissiveLift: 0.12,
  };

  // ============================================================================
  // 1. CONTEMPORARY ERGONOMIC OFFICE CHAIR
  // ============================================================================
  const chair = new THREE.Group();
  root.add(chair);

  const hub = materials.createEngravedMesh(new THREE.CylinderGeometry(0.052, 0.062, 0.075, 18), chairFrameMatOpts, {
    outlineThickness: 0.005,
    creases: true,
    creaseColor: PALETTE.phosphorGreen,
    creaseOpacity: 0.36,
  });
  hub.position.set(0, 0.12, 0);
  chair.add(hub);

  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2 + 0.24;
    const dx = Math.sin(angle);
    const dz = Math.cos(angle);
    const legGeom = createSculptedLoft({
      points: [
        [dx * 0.04, 0.132, dz * 0.04],
        [dx * 0.16, 0.118, dz * 0.16],
        [dx * 0.28, 0.092, dz * 0.28],
        [dx * 0.355, 0.074, dz * 0.355],
      ],
      lengthSegments: 16,
      radialSegments: 12,
      profileFn: (t, theta) => {
        const w = THREE.MathUtils.lerp(0.025, 0.015, t);
        const h = THREE.MathUtils.lerp(0.022, 0.014, t);
        return { rN: w, rB: h, offsetB: Math.sin(theta) > 0 ? 0.003 * (1 - t) : 0 };
      },
      capStart: true,
      capEnd: true,
    });
    chair.add(materials.createEngravedMesh(legGeom, chairFrameMatOpts, { outlineThickness: 0.0048 }));

    const casterGroup = new THREE.Group();
    casterGroup.position.set(dx * 0.355, 0.0, dz * 0.355);
    casterGroup.rotation.y = angle + 0.45;

    const stem = materials.createEngravedMesh(new THREE.CylinderGeometry(0.011, 0.014, 0.042, 10), chairFrameMatOpts, {
      outlineThickness: 0.0035,
    });
    stem.position.set(0, 0.056, 0);
    casterGroup.add(stem);

    const wheelGeom = new THREE.CylinderGeometry(0.028, 0.028, 0.014, 16);
    wheelGeom.rotateZ(Math.PI / 2);
    for (const side of [-0.015, 0.015]) {
      const wheel = materials.createEngravedMesh(wheelGeom, chairFabricMatOpts, {
        outlineThickness: 0.004,
        outlineLitColor: PALETTE.electricBlue,
      });
      wheel.position.set(side, 0.028, -0.01);
      casterGroup.add(wheel);
    }

    const hood = materials.createEngravedMesh(new THREE.BoxGeometry(0.044, 0.026, 0.048), chairFrameMatOpts, {
      outlineThickness: 0.0035,
    });
    hood.position.set(0, 0.048, -0.008);
    casterGroup.add(hood);
    chair.add(casterGroup);
  }

  // Pneumatic column & tilt mechanism
  const lowerTube = materials.createEngravedMesh(new THREE.CylinderGeometry(0.028, 0.031, 0.16, 16), chairFrameMatOpts, {
    outlineThickness: 0.0045,
  });
  lowerTube.position.set(0, 0.21, 0);
  chair.add(lowerTube);

  const upperPiston = materials.createEngravedMesh(
    new THREE.CylinderGeometry(0.019, 0.019, 0.15, 16),
    { ...chairFrameMatOpts, baseInk: PALETTE.boneWhite, inkDensity: 1.05 },
    { outlineThickness: 0.004 },
  );
  upperPiston.position.set(0, 0.34, 0);
  chair.add(upperPiston);

  const mechBox = materials.createEngravedMesh(createBeveledBox(0.22, 0.075, 0.25, 0.014, 2), chairFrameMatOpts, {
    outlineThickness: 0.0048,
    creases: true,
    creaseOpacity: 0.36,
  });
  mechBox.position.set(0, 0.405, 0.01);
  chair.add(mechBox);

  const tensionKnob = materials.createEngravedMesh(new THREE.CylinderGeometry(0.032, 0.026, 0.065, 14), chairFrameMatOpts, {
    outlineThickness: 0.004,
  });
  tensionKnob.rotation.x = 0.35;
  tensionKnob.position.set(0, 0.355, 0.11);
  chair.add(tensionKnob);

  for (const [lx, lz, paddleRot] of [
    [-0.18, 0.04, 0.15],
    [0.17, -0.04, -0.1],
  ]) {
    const rod = materials.createEngravedMesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.16, 8), chairFrameMatOpts, {
      outlineThickness: 0.0028,
    });
    rod.rotation.z = Math.PI / 2;
    rod.position.set(lx * 0.65, 0.39, lz);
    chair.add(rod);

    const paddle = materials.createEngravedMesh(createBeveledBox(0.055, 0.012, 0.036, 0.004, 2), chairFrameMatOpts, {
      outlineThickness: 0.003,
    });
    paddle.position.set(lx, 0.39, lz);
    paddle.rotation.y = paddleRot;
    chair.add(paddle);
  }

  // Contoured ergonomic seat cushion
  const seatGeom = createSculptedLoft({
    points: [
      [0, 0.462, -0.23],
      [0, 0.456, -0.06],
      [0, 0.465, 0.12],
      [0, 0.448, 0.27],
    ],
    lengthSegments: 24,
    radialSegments: 28,
    initialNormal: new THREE.Vector3(1, 0, 0),
    profileFn: (t, theta) => {
      const halfW = 0.255 * Math.sin(THREE.MathUtils.clamp(t * 0.88 + 0.08, 0.06, 0.96) * Math.PI) * 0.42 + 0.165;
      const thick = THREE.MathUtils.lerp(0.044, 0.036, t);
      const topDepress = Math.sin(theta) > 0 ? -0.014 * Math.sin(theta) * Math.sin(t * Math.PI) * (1 - Math.abs(Math.cos(theta))) : 0;
      return { rN: halfW, rB: thick, offsetB: topDepress };
    },
    capStart: true,
    capEnd: true,
    capStartDepth: 0.012,
    capEndDepth: 0.015,
    uvRepeatU: 2.0,
    uvRepeatV: 1.5,
  });
  chair.add(
    materials.createEngravedMesh(seatGeom, chairFabricMatOpts, {
      outlineThickness: 0.006,
      outlineLitColor: PALETTE.electricBlue,
    }),
  );

  // Curved spine-support frame & sleek arched backrest rails (no awkward side-poking headrest!)
  const spineSupportGeom = createSculptedLoft({
    points: [
      [0, 0.40, -0.04],
      [0, 0.41, -0.24],
      [0, 0.54, -0.35],
      [0, 0.78, -0.47],
      [0, 1.02, -0.59],
    ],
    lengthSegments: 28,
    radialSegments: 14,
    initialNormal: new THREE.Vector3(1, 0, 0),
    profileFn: (t) => ({
      rN: THREE.MathUtils.lerp(0.046, 0.024, t),
      rB: THREE.MathUtils.lerp(0.022, 0.015, t),
    }),
    capStart: true,
    capEnd: true,
  });
  chair.add(
    materials.createEngravedMesh(spineSupportGeom, chairFrameMatOpts, {
      outlineThickness: 0.0052,
      creases: true,
      creaseOpacity: 0.35,
    }),
  );

  for (const side of [-1, 1]) {
    const railGeom = createSculptedLoft({
      points: [
        [side * 0.16, 0.50, -0.25],
        [side * 0.235, 0.68, -0.35],
        [side * 0.245, 0.90, -0.46],
        [side * 0.185, 1.10, -0.58],
        [0.0, 1.17, -0.63],
      ],
      lengthSegments: 26,
      radialSegments: 12,
      profileFn: (t) => ({
        rN: THREE.MathUtils.lerp(0.018, 0.014, t),
        rB: THREE.MathUtils.lerp(0.020, 0.014, t),
      }),
      capStart: true,
      capEnd: true,
    });
    chair.add(materials.createEngravedMesh(railGeom, chairFrameMatOpts, { outlineThickness: 0.005 }));
  }

  const backMeshGeom = createSculptedRibbon({
    points: [
      [0, 0.52, -0.255],
      [0, 0.72, -0.355],
      [0, 0.94, -0.47],
      [0, 1.14, -0.595],
    ],
    lengthSegments: 28,
    widthSegments: 16,
    initialNormal: new THREE.Vector3(1, 0, 0),
    widthFn: (t) => 0.34 + Math.sin(t * Math.PI) * 0.14 - t * 0.06,
    curlFn: (_t, s) => -0.045 * (1 - s * s),
  });
  chair.add(
    materials.createEngravedMesh(
      backMeshGeom,
      { ...chairFabricMatOpts, hatchScale: 68.0, crossWeight: 1.0, side: THREE.DoubleSide },
      { outline: false },
    ),
  );

  for (let r = 0; r < 8; r++) {
    const rt = 0.14 + (r / 7) * 0.74;
    const ry = THREE.MathUtils.lerp(0.54, 1.10, rt);
    const rz = THREE.MathUtils.lerp(-0.28, -0.585, rt);
    const halfW = (0.17 + Math.sin(rt * Math.PI) * 0.068) * 0.94;
    const ribGeom = createSculptedLoft({
      points: [
        [-halfW, ry, rz + 0.025],
        [0, ry, rz - 0.015],
        [halfW, ry, rz + 0.025],
      ],
      lengthSegments: 12,
      radialSegments: 8,
      profileFn: () => ({ rN: 0.0055, rB: r === 2 ? 0.016 : 0.005 }),
      capStart: false,
      capEnd: false,
    });
    chair.add(materials.createEngravedMesh(ribGeom, chairFrameMatOpts, { outlineThickness: 0.0028 }));
  }

  for (const side of [-1, 1]) {
    const armStemGeom = createSculptedLoft({
      points: [
        [side * 0.14, 0.415, 0.0],
        [side * 0.275, 0.435, 0.01],
        [side * 0.295, 0.56, 0.02],
        [side * 0.295, 0.675, 0.03],
      ],
      lengthSegments: 18,
      radialSegments: 12,
      profileFn: (t) => ({
        rN: THREE.MathUtils.lerp(0.018, 0.015, t),
        rB: THREE.MathUtils.lerp(0.022, 0.017, t),
      }),
    });
    chair.add(materials.createEngravedMesh(armStemGeom, chairFrameMatOpts, { outlineThickness: 0.0045 }));

    const armPad = materials.createEngravedMesh(createBeveledBox(0.084, 0.026, 0.27, 0.011, 3), chairFabricMatOpts, {
      outlineThickness: 0.0045,
    });
    armPad.position.set(side * 0.295, 0.688, 0.075);
    chair.add(armPad);
  }

  // ============================================================================
  // 2. EXHAUSTED CENTRAL FIGURE — SEAMLESS ANATOMY, CLOTHING FOLDS & TRAINERS
  // ============================================================================
  const figure = new THREE.Group();
  root.add(figure);

  function buildSculptedHand({ side = -1, curlAmount = 1.0 } = {}) {
    const handGroup = new THREE.Group();

    const palmGeom = createSculptedLoft({
      points: [
        [0, 0.0, 0],
        [0, -0.028, 0.004],
        [0, -0.062, 0.007],
        [0, -0.088, 0.010],
      ],
      lengthSegments: 14,
      radialSegments: 18,
      initialNormal: new THREE.Vector3(1, 0, 0),
      profileFn: (t, theta) => {
        const w = THREE.MathUtils.lerp(0.030, 0.044, Math.sin(t * Math.PI * 0.62 + 0.2));
        const d = THREE.MathUtils.lerp(0.020, 0.014, t);
        const thumbSide = Math.cos(theta) * (-side);
        const thenar = Math.max(0, thumbSide) * Math.max(0, Math.sin(theta)) * Math.sin(t * Math.PI) * 0.011;
        return { rN: w, rB: d + thenar };
      },
      capStart: true,
      capEnd: true,
      capEndDepth: 0.008,
    });
    handGroup.add(
      materials.createEngravedMesh(palmGeom, skinMatOpts, {
        outlineThickness: 0.0038,
        outlineLitColor: PALETTE.amber,
      }),
    );

    const fingerPivots = [];
    const fingerSpecs = [
      { x: -side * 0.031, y: -0.086, z: 0.008, len: 0.078, r: 0.0092, curl: 0.72 * curlAmount, splay: -side * 0.08 },
      { x: -side * 0.010, y: -0.090, z: 0.009, len: 0.086, r: 0.0096, curl: 0.84 * curlAmount, splay: -side * 0.01 },
      { x: side * 0.012, y: -0.087, z: 0.007, len: 0.080, r: 0.0090, curl: 0.96 * curlAmount, splay: side * 0.05 },
      { x: side * 0.031, y: -0.081, z: 0.004, len: 0.064, r: 0.0078, curl: 1.08 * curlAmount, splay: side * 0.12 },
    ];

    for (const f of fingerSpecs) {
      const fPivot = new THREE.Group();
      fPivot.position.set(f.x, f.y, f.z);
      fPivot.rotation.z = f.splay;

      const l1 = f.len * 0.44;
      const l2 = f.len * 0.32;
      const l3 = f.len * 0.24;
      const c1 = f.curl * 0.45;
      const c2 = f.curl * 1.15;
      const c3 = f.curl * 1.72;

      const p0 = new THREE.Vector3(0, 0, 0);
      const p1 = new THREE.Vector3(0, -Math.cos(c1) * l1, Math.sin(c1) * l1);
      const p2 = p1.clone().add(new THREE.Vector3(0, -Math.cos(c2) * l2, Math.sin(c2) * l2));
      const p3 = p2.clone().add(new THREE.Vector3(0, -Math.cos(c3) * l3, Math.sin(c3) * l3));

      const fGeom = createSculptedLoft({
        points: [p0, p1, p2, p3],
        lengthSegments: 16,
        radialSegments: 10,
        profileFn: (t) => {
          const k1 = Math.exp(-Math.pow((t - 0.42) / 0.08, 2)) * 0.12;
          const k2 = Math.exp(-Math.pow((t - 0.74) / 0.07, 2)) * 0.09;
          const taper = THREE.MathUtils.lerp(1.0, 0.56, t) * (1.0 + k1 + k2);
          return { rN: f.r * taper, rB: f.r * taper * 0.92 };
        },
        capStart: true,
        capEnd: true,
        capEndDepth: f.r * 0.5,
      });
      fPivot.add(
        materials.createEngravedMesh(fGeom, skinMatOpts, {
          outlineThickness: 0.0028,
          outlineLitColor: PALETTE.amber,
        }),
      );
      handGroup.add(fPivot);
      fingerPivots.push(fPivot);
    }

    const thumbPivot = new THREE.Group();
    thumbPivot.position.set(-side * 0.036, -0.034, 0.012);
    const tGeom = createSculptedLoft({
      points: [
        [0, 0, 0],
        [-side * 0.022, -0.026, 0.024],
        [-side * 0.024, -0.052, 0.044],
        [-side * 0.010, -0.068, 0.058],
      ],
      lengthSegments: 14,
      radialSegments: 10,
      profileFn: (t) => {
        const taper = THREE.MathUtils.lerp(1.05, 0.62, t);
        return { rN: 0.0115 * taper, rB: 0.0105 * taper };
      },
      capStart: true,
      capEnd: true,
      capEndDepth: 0.006,
    });
    thumbPivot.add(
      materials.createEngravedMesh(tGeom, skinMatOpts, {
        outlineThickness: 0.003,
        outlineLitColor: PALETTE.amber,
      }),
    );
    handGroup.add(thumbPivot);

    return { handGroup, fingerPivots, thumbPivot };
  }

  function buildDetailedTrainer(side = 1) {
    const shoe = new THREE.Group();

    // Smooth dome-tapered midsole (closes smoothly at front & rear with zero cap-dot artifacts!)
    const midsoleGeom = createSculptedLoft({
      points: [
        [0, 0.024, -0.092],
        [0, 0.024, -0.070],
        [0, 0.023, -0.010],
        [0, 0.020, 0.088],
        [0, 0.021, 0.168],
        [0, 0.025, 0.212],
        [0, 0.028, 0.224],
      ],
      lengthSegments: 30,
      radialSegments: 20,
      initialNormal: new THREE.Vector3(1, 0, 0),
      profileFn: (t, theta) => {
        const capEnv = Math.sin(THREE.MathUtils.clamp(t, 0.001, 0.999) * Math.PI);
        const endRound = Math.pow(capEnv, 0.35);
        const widthProfile =
          (0.044 +
            0.015 * Math.sin(Math.pow(t, 0.78) * Math.PI) -
            0.009 * Math.exp(-Math.pow((t - 0.34) / 0.14, 2))) *
          endRound;
        const h = THREE.MathUtils.lerp(0.025, 0.016, t) * Math.pow(capEnv, 0.28);
        const groove = Math.exp(-Math.pow(Math.sin(theta) / 0.28, 2)) * -0.003 * endRound;
        return {
          rN: Math.max(0.002, widthProfile + groove),
          rB: Math.max(0.002, h),
          offsetN: side * 0.005 * Math.sin(t * Math.PI),
        };
      },
      capStart: false,
      capEnd: false,
    });
    shoe.add(
      materials.createEngravedMesh(midsoleGeom, sneakerSoleMatOpts, {
        outlineThickness: 0.0042,
        outlineLitColor: PALETTE.phosphorGreen,
      }),
    );

    const lugGeom = new THREE.BoxGeometry(0.080, 0.009, 0.015);
    for (let i = 0; i < 11; i++) {
      const lt = i / 10;
      const lz = THREE.MathUtils.lerp(-0.072, 0.185, lt);
      const scaleX = 0.82 + 0.28 * Math.sin(lt * Math.PI) - 0.26 * Math.pow(Math.max(0, lt - 0.8) / 0.2, 2);
      const lug = materials.createEngravedMesh(lugGeom, chairFrameMatOpts, { outline: false });
      lug.position.set(side * 0.004 * Math.sin(lt * Math.PI), 0.004, lz);
      lug.scale.set(scaleX, 1, 1);
      shoe.add(lug);
    }

    // Smooth dome-tapered sneaker upper (eliminates any front toe cap artifact!)
    const upperGeom = createSculptedLoft({
      points: [
        [0, 0.056, -0.082],
        [0, 0.064, -0.056],
        [0, 0.068, -0.012],
        [0, 0.058, 0.058],
        [0, 0.044, 0.135],
        [0, 0.035, 0.194],
        [0, 0.030, 0.212],
      ],
      lengthSegments: 30,
      radialSegments: 22,
      initialNormal: new THREE.Vector3(1, 0, 0),
      profileFn: (t, theta) => {
        const capEnv = Math.sin(THREE.MathUtils.clamp(t, 0.001, 0.999) * Math.PI);
        const endRound = Math.pow(capEnv, 0.34);
        const w = (0.042 + 0.014 * Math.sin(Math.pow(t, 0.8) * Math.PI)) * endRound;
        const h = THREE.MathUtils.lerp(0.046, 0.020, Math.pow(t, 0.82)) * Math.pow(capEnv, 0.28);
        const bottomFlat = Math.sin(theta) < 0 ? 0.55 : 1.0;
        const toeCrease = Math.exp(-Math.pow((t - 0.68) / 0.07, 2)) * Math.max(0, Math.sin(theta)) * -0.003;
        return {
          rN: Math.max(0.002, w),
          rB: Math.max(0.002, h * bottomFlat + toeCrease),
          offsetN: side * 0.005 * Math.sin(t * Math.PI),
        };
      },
      capStart: false,
      capEnd: false,
    });
    shoe.add(
      materials.createEngravedMesh(upperGeom, sneakerUpperMatOpts, {
        outlineThickness: 0.0044,
        outlineLitColor: PALETTE.electricBlue,
      }),
    );

    const collarGeom = new THREE.TorusGeometry(0.044, 0.014, 10, 20);
    collarGeom.rotateX(Math.PI / 2 - 0.22);
    const collar = materials.createEngravedMesh(collarGeom, sneakerSoleMatOpts, { outlineThickness: 0.0032 });
    collar.position.set(0, 0.106, -0.032);
    collar.scale.set(0.95, 1.0, 1.15);
    shoe.add(collar);

    const tongueGeom = createSculptedRibbon({
      points: [
        [0, 0.068, 0.065],
        [0, 0.095, 0.035],
        [0, 0.124, 0.012],
      ],
      lengthSegments: 10,
      widthSegments: 6,
      initialNormal: new THREE.Vector3(1, 0, 0),
      widthFn: (t) => THREE.MathUtils.lerp(0.052, 0.042, t),
      curlFn: (_t, s) => -0.009 * s * s,
    });
    shoe.add(
      materials.createEngravedMesh(
        tongueGeom,
        { ...sneakerUpperMatOpts, side: THREE.DoubleSide },
        { outlineThickness: 0.0028 },
      ),
    );

    const heelTab = materials.createEngravedMesh(createBeveledBox(0.016, 0.034, 0.010, 0.003, 2), sneakerAccentMatOpts, {
      outlineThickness: 0.0026,
    });
    heelTab.position.set(0, 0.118, -0.082);
    heelTab.rotation.x = -0.32;
    shoe.add(heelTab);

    for (const sx of [-1, 1]) {
      const sideStripe = materials.createEngravedMesh(
        createBeveledBox(0.006, 0.016, 0.085, 0.002, 1),
        sneakerSoleMatOpts,
        { outline: false },
      );
      sideStripe.position.set(sx * 0.047, 0.055, 0.025);
      sideStripe.rotation.x = -0.18;
      shoe.add(sideStripe);
    }

    const eyeletGeom = new THREE.TorusGeometry(0.0046, 0.0016, 6, 10);
    for (let i = 0; i < 5; i++) {
      const lt = i / 4;
      const lz = THREE.MathUtils.lerp(0.118, 0.036, lt);
      const ly = THREE.MathUtils.lerp(0.068, 0.103, lt);
      const lx = THREE.MathUtils.lerp(0.026, 0.031, lt);

      for (const sx of [-1, 1]) {
        const ey = materials.createEngravedMesh(eyeletGeom, chairFrameMatOpts, { outline: false });
        ey.position.set(sx * lx, ly, lz);
        ey.rotation.x = Math.PI / 2 - 0.35;
        ey.rotation.y = sx * 0.25;
        shoe.add(ey);
      }

      if (i < 4) {
        const nextLz = THREE.MathUtils.lerp(0.118, 0.036, (i + 1) / 4);
        const nextLy = THREE.MathUtils.lerp(0.068, 0.103, (i + 1) / 4);
        const nextLx = THREE.MathUtils.lerp(0.026, 0.031, (i + 1) / 4);
        for (const dir of [-1, 1]) {
          const curve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(dir * lx, ly + 0.002, lz),
            new THREE.Vector3(0, (ly + nextLy) * 0.5 + 0.006, (lz + nextLz) * 0.5),
            new THREE.Vector3(-dir * nextLx, nextLy + 0.002, nextLz),
          ]);
          shoe.add(
            materials.createEngravedMesh(new THREE.TubeGeometry(curve, 10, 0.0026, 6, false), sneakerSoleMatOpts, {
              outline: false,
            }),
          );
        }
      }
    }

    for (const bx of [-1, 1]) {
      const bowCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.108, 0.034),
        new THREE.Vector3(bx * 0.028, 0.116, 0.044),
        new THREE.Vector3(bx * 0.042, 0.095, 0.056),
        new THREE.Vector3(bx * 0.018, 0.098, 0.042),
        new THREE.Vector3(0, 0.106, 0.036),
      ]);
      shoe.add(
        materials.createEngravedMesh(new THREE.TubeGeometry(bowCurve, 16, 0.0025, 6, false), sneakerSoleMatOpts, {
          outline: false,
        }),
      );

      const tailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.106, 0.036),
        new THREE.Vector3(bx * 0.048, 0.088, 0.068),
        new THREE.Vector3(bx * 0.058, 0.046, 0.092),
        new THREE.Vector3(bx * 0.056, 0.018, 0.104),
      ]);
      shoe.add(
        materials.createEngravedMesh(new THREE.TubeGeometry(tailCurve, 14, 0.0024, 6, false), sneakerSoleMatOpts, {
          outline: false,
        }),
      );
    }

    return shoe;
  }

  // --- A. PELVIS & SLUMPED HIPS ---
  const pelvisGeom = createSculptedLoft({
    points: [
      [0, 0.495, -0.06],
      [0, 0.528, 0.07],
      [0, 0.535, 0.21],
    ],
    lengthSegments: 16,
    radialSegments: 26,
    initialNormal: new THREE.Vector3(1, 0, 0),
    profileFn: (t, theta) => {
      const w = THREE.MathUtils.lerp(0.205, 0.222, Math.sin(t * Math.PI * 0.7 + 0.2));
      const h = THREE.MathUtils.lerp(0.108, 0.120, Math.sin(t * Math.PI));
      const seatFlat = Math.sin(theta) < -0.25 ? 0.72 : 1.0;
      const crease = Math.sin(theta * 4.0 + t * 9.0) * 0.007;
      return { rN: w + crease, rB: h * seatFlat };
    },
    capStart: true,
    capEnd: true,
    capStartDepth: 0.03,
    capEndDepth: 0.03,
  });
  figure.add(
    materials.createEngravedMesh(pelvisGeom, trouserMatOpts, {
      outlineThickness: 0.0065,
      outlineLitColor: PALETTE.electricBlue,
    }),
  );

  // --- B. ASYMMETRIC EXTENDED LEGS IN CREASED BAGGY TROUSERS ---
  const leftLegGeom = createSculptedLoft({
    points: [
      [0.095, 0.528, 0.11],
      [0.165, 0.492, 0.42],
      [0.218, 0.395, 0.69],
      [0.278, 0.245, 0.94],
      [0.325, 0.112, 1.13],
    ],
    lengthSegments: 44,
    radialSegments: 28,
    initialNormal: new THREE.Vector3(1, 0, 0),
    profileFn: (t, theta) => {
      const baseR =
        THREE.MathUtils.lerp(0.116, 0.064, Math.pow(t, 0.85)) +
        0.012 * Math.exp(-Math.pow((t - 0.70) / 0.14, 2)) +
        0.014 * Math.exp(-Math.pow((t - 0.95) / 0.06, 2));
      const thighDrape = Math.sin(theta * 3.0 - t * 14.0) * 0.0075 * (1.0 - t * 0.4);
      const kneeWrinkle = Math.exp(-Math.pow((t - 0.48) / 0.10, 2)) * Math.sin(t * 62.0 + theta) * 0.009;
      const cuffStack = Math.exp(-Math.pow((t - 0.92) / 0.08, 2)) * Math.sin(t * 78.0) * 0.007;
      const seamWelt = Math.exp(-Math.pow(Math.sin(theta * 0.5) / 0.08, 2)) * 0.004;
      const r = baseR + thighDrape + kneeWrinkle + cuffStack + seamWelt;
      return { rN: r * 0.96, rB: r * 1.05 };
    },
    capStart: true,
    capEnd: true,
    uvRepeatU: 2.0,
    uvRepeatV: 4.5,
  });
  figure.add(
    materials.createEngravedMesh(leftLegGeom, trouserMatOpts, {
      outlineThickness: 0.0068,
      outlineLitColor: PALETTE.electricBlue,
    }),
  );

  const rightLegGeom = createSculptedLoft({
    points: [
      [-0.095, 0.528, 0.11],
      [-0.175, 0.495, 0.41],
      [-0.228, 0.425, 0.64],
      [-0.215, 0.255, 0.74],
      [-0.205, 0.108, 0.81],
    ],
    lengthSegments: 44,
    radialSegments: 28,
    initialNormal: new THREE.Vector3(1, 0, 0),
    profileFn: (t, theta) => {
      const baseR =
        THREE.MathUtils.lerp(0.118, 0.065, Math.pow(t, 0.85)) +
        0.014 * Math.exp(-Math.pow((t - 0.68) / 0.14, 2)) +
        0.013 * Math.exp(-Math.pow((t - 0.95) / 0.06, 2));
      const bendFold =
        Math.exp(-Math.pow((t - 0.50) / 0.12, 2)) *
        (Math.sin(t * 54.0 + Math.cos(theta) * 1.5) * 0.011 + Math.max(0, -Math.sin(theta)) * -0.012);
      const clothDrape = Math.sin(theta * 3.0 + t * 12.0) * 0.0075;
      const cuffStack = Math.exp(-Math.pow((t - 0.92) / 0.08, 2)) * Math.sin(t * 72.0) * 0.008;
      const seamWelt = Math.exp(-Math.pow(Math.cos(theta * 0.5) / 0.08, 2)) * 0.004;
      const r = baseR + bendFold + clothDrape + cuffStack + seamWelt;
      return { rN: r * 0.98, rB: r * 1.04 };
    },
    capStart: true,
    capEnd: true,
    uvRepeatU: 2.0,
    uvRepeatV: 4.5,
  });
  figure.add(
    materials.createEngravedMesh(rightLegGeom, trouserMatOpts, {
      outlineThickness: 0.007,
      outlineLitColor: PALETTE.electricBlue,
    }),
  );

  const leftShoe = buildDetailedTrainer(1);
  leftShoe.position.set(0.335, 0.018, 1.155);
  leftShoe.rotation.set(-0.34, 0.34, -0.10);
  figure.add(leftShoe);

  const rightShoe = buildDetailedTrainer(-1);
  rightShoe.position.set(-0.205, 0.002, 0.835);
  rightShoe.rotation.set(0.0, -0.24, 0.0);
  figure.add(rightShoe);

  // --- C. UPPER BODY BREATHING RIG (DEEP EXHAUSTED ARCH, SEAMLESS SHOULDERS & DRAPED HOODIE HEM) ---
  const upperBodyPivot = new THREE.Group();
  upperBodyPivot.position.set(0, 0.52, 0.02);
  figure.add(upperBodyPivot);

  // Oversized draped hoodie torso extending down over the hip junction with organic horizontal slump folds
  const torsoGeom = createSculptedLoft({
    points: [
      [0, -0.04, 0.14],   // Baggy hoodie hem draping naturally over the seated lap crease!
      [0, 0.13, -0.03],   // Slouched compressed waist
      [0, 0.35, -0.18],   // Ribcage / arched chest
      [0, 0.54, -0.30],   // Broad relaxed drooping shoulders
      [0, 0.65, -0.36],   // Collar rim
    ],
    lengthSegments: 54,
    radialSegments: 40,
    initialNormal: new THREE.Vector3(1, 0, 0),
    profileFn: (t, theta) => {
      // Smooth continuous silhouette flaring cleanly across the broad shoulders & draped hip hem
      const width =
        0.228 -
        0.024 * Math.exp(-Math.pow((t - 0.34) / 0.18, 2)) +
        0.056 * Math.exp(-Math.pow((t - 0.78) / 0.18, 2)) -
        0.155 * Math.pow(Math.max(0, t - 0.82) / 0.18, 1.45);

      const depth =
        0.134 +
        0.020 * Math.sin(t * Math.PI * 0.85) -
        0.058 * Math.pow(Math.max(0, t - 0.82) / 0.18, 1.35);

      const frontMask = Math.max(0, Math.sin(theta));
      const backMask = Math.max(0, -Math.sin(theta));

      const sternumDip =
        -0.008 * Math.exp(-Math.pow(Math.cos(theta) / 0.28, 2)) * frontMask * Math.exp(-Math.pow((t - 0.64) / 0.18, 2));

      const slumpFolds =
        frontMask *
        Math.exp(-Math.pow((t - 0.30) / 0.22, 2)) *
        (Math.sin(t * 44.0 + Math.cos(theta) * 1.9) * 0.014 + Math.cos(t * 24.0) * 0.007);

      const shoulderFolds = Math.sin(theta * 5.0 + t * 16.0) * 0.006 * Math.exp(-Math.pow((t - 0.72) / 0.20, 2));
      const hemRib = Math.exp(-Math.pow((t - 0.06) / 0.045, 2)) * 0.009;
      const backPress = -0.012 * backMask * Math.sin(t * Math.PI);

      return {
        rN: Math.max(0.055, width + shoulderFolds + hemRib),
        rB: Math.max(0.045, depth + sternumDip + slumpFolds + backPress + hemRib * 0.7),
      };
    },
    capStart: true,
    capEnd: true,
    capStartDepth: 0.02,
    capEndDepth: 0.015,
    uvRepeatU: 2.5,
    uvRepeatV: 4.0,
  });
  upperBodyPivot.add(
    materials.createEngravedMesh(torsoGeom, hoodieMatOpts, {
      outlineThickness: 0.0072,
      outlineLitColor: PALETTE.amber,
      outlineLightTint: 0.74,
    }),
  );

  // Layered kangaroo pocket curving cleanly across the slumped mid-stomach hoodie front
  const pocketGeom = createSculptedRibbon({
    points: [
      [0, 0.12, 0.132],
      [0, 0.20, 0.072],
      [0, 0.28, 0.014],
    ],
    lengthSegments: 14,
    widthSegments: 14,
    initialNormal: new THREE.Vector3(1, 0, 0),
    widthFn: (t) => THREE.MathUtils.lerp(0.27, 0.20, t),
    curlFn: (_t, s) => -0.044 * s * s + 0.016,
  });
  upperBodyPivot.add(
    materials.createEngravedMesh(
      pocketGeom,
      { ...hoodieMatOpts, hatchAngle: 0.45, side: THREE.DoubleSide },
      { outlineThickness: 0.004 },
    ),
  );

  // Ribbed hoodie collar framing the base of the tilted neck cleanly
  const collarRing = materials.createEngravedMesh(
    new THREE.TorusGeometry(0.088, 0.022, 12, 24),
    hoodieMatOpts,
    { outlineThickness: 0.0042, outlineLitColor: PALETTE.amber },
  );
  collarRing.position.set(0, 0.635, -0.345);
  collarRing.rotation.x = Math.PI / 2 + 0.56;
  upperBodyPivot.add(collarRing);

  // Bunched hood resting smoothly behind neck & collar
  const hoodGeom = createSculptedLoft({
    points: [
      [-0.115, 0.61, -0.27],
      [-0.130, 0.67, -0.39],
      [0.0, 0.69, -0.48],
      [0.130, 0.67, -0.39],
      [0.115, 0.61, -0.27],
    ],
    lengthSegments: 28,
    radialSegments: 16,
    profileFn: (t, theta) => {
      const bulk = 0.050 + 0.024 * Math.sin(t * Math.PI);
      const bunched = Math.sin(t * 28.0 + theta * 2.0) * 0.008;
      return { rN: bulk + bunched, rB: bulk * 0.82 + bunched };
    },
    capStart: true,
    capEnd: true,
  });
  upperBodyPivot.add(
    materials.createEngravedMesh(hoodGeom, hoodieMatOpts, {
      outlineThickness: 0.0058,
      outlineLitColor: PALETTE.hotMagenta,
    }),
  );

  // Hoodie drawstrings draping down the arched chest
  for (const sx of [-1, 1]) {
    const stringCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.042, 0.60, -0.235),
      new THREE.Vector3(sx * 0.056, 0.49, -0.155),
      new THREE.Vector3(sx * 0.048, 0.38, -0.085),
      new THREE.Vector3(sx * 0.054, 0.31, -0.052),
    ]);
    upperBodyPivot.add(
      materials.createEngravedMesh(new THREE.TubeGeometry(stringCurve, 18, 0.0042, 6, false), sneakerSoleMatOpts, {
        outline: false,
      }),
    );
  }

  // --- D. EXPOSED ARCHED THROAT, JAWLINE, CHIN, CHEEKBONES, EARS & FRACTURED SKULL RIM ---
  const neckGeom = createSculptedLoft({
    points: [
      [0, 0.61, -0.34],
      [0, 0.69, -0.41],
      [0, 0.77, -0.49],
    ],
    lengthSegments: 18,
    radialSegments: 24,
    initialNormal: new THREE.Vector3(1, 0, 0),
    profileFn: (t, theta) => {
      const rX = THREE.MathUtils.lerp(0.068, 0.057, t);
      const rZ = THREE.MathUtils.lerp(0.064, 0.056, t);
      const tendon = Math.exp(-Math.pow((Math.abs(Math.cos(theta)) - 0.58) / 0.22, 2)) * Math.max(0, Math.sin(theta)) * 0.0065;
      const throat = Math.exp(-Math.pow(Math.cos(theta) / 0.22, 2)) * Math.max(0, Math.sin(theta)) * 0.005 * Math.sin(t * Math.PI);
      return { rN: rX + tendon, rB: rZ + throat };
    },
    capStart: true,
    capEnd: true,
  });
  upperBodyPivot.add(
    materials.createEngravedMesh(neckGeom, skinMatOpts, {
      outlineThickness: 0.0038,
      outlineLitColor: PALETTE.amber,
      outlineLightTint: 0.85,
    }),
  );

  // Sculpted tilted-back human lower face (clear chin, jawline, parted lip line, cheekbones & ears!)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.78, -0.50);
  headGroup.rotation.x = -0.96; // Tilted dramatically back toward the ceiling
  upperBodyPivot.add(headGroup);

  const lowerHeadGeom = createSculptedLoft({
    points: [
      [0, -0.025, 0.0],   // Under-jaw base
      [0, 0.026, 0.016],  // Chin prominence
      [0, 0.072, 0.010],  // Mouth / cheek plane
      [0, 0.118, -0.004], // Fractured temple / cheekbone crater rim
    ],
    lengthSegments: 22,
    radialSegments: 30,
    initialNormal: new THREE.Vector3(1, 0, 0),
    profileFn: (t, theta) => {
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      const w = THREE.MathUtils.lerp(0.056, 0.088, Math.pow(t, 0.62));
      const d = THREE.MathUtils.lerp(0.064, 0.098, Math.pow(t, 0.58));
      // Unmistakable sculpted chin & subtle lip contour on front (+sinT)
      const chin = Math.max(0, sinT) * Math.exp(-Math.pow(cosT / 0.38, 2)) * Math.exp(-Math.pow((t - 0.34) / 0.22, 2)) * 0.032;
      const lips = Math.max(0, sinT) * Math.exp(-Math.pow(cosT / 0.30, 2)) * Math.exp(-Math.pow((t - 0.68) / 0.11, 2)) * 0.012;
      const cheek = Math.exp(-Math.pow((Math.abs(cosT) - 0.66) / 0.24, 2)) * Math.max(0, sinT) * Math.pow(t, 1.3) * 0.011;
      const rimJagged = Math.pow(t, 3.0) * (Math.sin(theta * 5.0) * 0.014 + Math.cos(theta * 9.0) * 0.006);
      return {
        rN: w + cheek,
        rB: d + chin + lips,
        offsetT: rimJagged,
      };
    },
    capStart: true,
    capEnd: false,
  });
  headGroup.add(
    materials.createEngravedMesh(
      lowerHeadGeom,
      { ...skinMatOpts, side: THREE.DoubleSide },
      {
        outlineThickness: 0.0042,
        outlineLitColor: PALETTE.hotMagenta,
        outlineLightTint: 0.9,
      },
    ),
  );

  const innerCrater = new THREE.Mesh(
    new THREE.SphereGeometry(0.084, 20, 14, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58),
    new THREE.MeshBasicMaterial({ color: PALETTE.carbonBlack, side: THREE.BackSide }),
  );
  innerCrater.position.set(0, 0.11, -0.005);
  headGroup.add(innerCrater);

  for (const sx of [-1, 1]) {
    const earGeom = createSculptedLoft({
      points: [
        [0, 0.0, 0],
        [sx * 0.012, 0.016, -0.008],
        [sx * 0.010, 0.036, -0.004],
        [0, 0.044, 0.006],
      ],
      lengthSegments: 10,
      radialSegments: 8,
      profileFn: (t) => ({ rN: 0.0075 * (0.7 + 0.3 * Math.sin(t * Math.PI)), rB: 0.0055 }),
    });
    const ear = materials.createEngravedMesh(earGeom, skinMatOpts, { outlineThickness: 0.0028 });
    ear.position.set(sx * 0.078, 0.064, -0.014);
    headGroup.add(ear);
  }

  // World-upright crown anchor seated snugly inside the open fractured skull!
  const headCrownAnchor = new THREE.Group();
  headCrownAnchor.position.set(0, 0.86, -0.57);
  upperBodyPivot.add(headCrownAnchor);

  // --- E. FOREGROUND LIFELESS HANGING ARM (Right arm, local -X, seamless raglan shoulder!) ---
  const rightArmGroup = new THREE.Group();
  upperBodyPivot.add(rightArmGroup);

  const rightSleeveGeom = createSculptedLoft({
    points: [
      [-0.145, 0.525, -0.28], // Buried seamlessly inside broad sloping shoulder — ZERO ball-joint cap!
      [-0.245, 0.455, -0.23], // Natural relaxed deltoid slope
      [-0.315, 0.285, -0.14], // Dropped upper arm
      [-0.358, 0.065, -0.06], // Forearm hanging dead straight down
      [-0.370, -0.095, -0.01], // Snug ribbed hoodie cuff
    ],
    lengthSegments: 38,
    radialSegments: 26,
    initialNormal: new THREE.Vector3(0, 0, 1),
    profileFn: (t, theta) => {
      const baseR =
        THREE.MathUtils.lerp(0.088, 0.048, Math.pow(t, 0.82)) -
        0.007 * Math.exp(-Math.pow((t - 0.97) / 0.04, 2));
      const sleeveFold =
        Math.sin(theta * 3.0 + t * 15.0) * 0.006 +
        Math.exp(-Math.pow((t - 0.52) / 0.12, 2)) * Math.sin(t * 54.0) * 0.0075;
      return { rN: baseR + sleeveFold, rB: (baseR + sleeveFold) * 0.95 };
    },
    capStart: false,
    capEnd: true,
    uvRepeatU: 2.0,
    uvRepeatV: 4.0,
  });
  rightArmGroup.add(
    materials.createEngravedMesh(rightSleeveGeom, hoodieMatOpts, {
      outlineThickness: 0.0062,
      outlineLitColor: PALETTE.amber,
    }),
  );

  // Tapered bare forearm & wrist emerging softly from cuff
  const rightWristGeom = createSculptedLoft({
    points: [
      [-0.369, -0.078, -0.012],
      [-0.374, -0.148, 0.004],
      [-0.376, -0.205, 0.014],
    ],
    lengthSegments: 14,
    radialSegments: 18,
    initialNormal: new THREE.Vector3(1, 0, 0),
    profileFn: (t) => ({
      rN: THREE.MathUtils.lerp(0.036, 0.029, t),
      rB: THREE.MathUtils.lerp(0.031, 0.021, t),
    }),
    capStart: true,
    capEnd: true,
  });
  rightArmGroup.add(
    materials.createEngravedMesh(rightWristGeom, skinMatOpts, {
      outlineThickness: 0.0042,
      outlineLitColor: PALETTE.amber,
    }),
  );

  const rightHandRig = buildSculptedHand({ side: -1, curlAmount: 1.05 });
  rightHandRig.handGroup.position.set(-0.376, -0.204, 0.014);
  rightHandRig.handGroup.rotation.set(0.14, 1.38, -0.08);
  rightArmGroup.add(rightHandRig.handGroup);

  // --- F. DESK-SIDE RESTING ARM (Left arm, local +X, seamless shoulder + rare reach rig!) ---
  const leftShoulderPivot = new THREE.Group();
  leftShoulderPivot.position.set(0.165, 0.520, -0.28);
  upperBodyPivot.add(leftShoulderPivot);

  const leftUpperArmGeom = createSculptedLoft({
    points: [
      [0, 0, 0],
      [0.098, -0.09, 0.06],
      [0.145, -0.26, 0.17],
    ],
    lengthSegments: 24,
    radialSegments: 22,
    profileFn: (t, theta) => {
      const r = THREE.MathUtils.lerp(0.086, 0.062, t) + Math.sin(theta * 3.0 + t * 14.0) * 0.006;
      return { rN: r, rB: r * 0.94 };
    },
    capStart: false,
    capEnd: true,
    uvRepeatU: 2.0,
    uvRepeatV: 2.5,
  });
  leftShoulderPivot.add(
    materials.createEngravedMesh(leftUpperArmGeom, hoodieMatOpts, {
      outlineThickness: 0.0058,
      outlineLitColor: PALETTE.phosphorGreen,
    }),
  );

  const leftElbowPivot = new THREE.Group();
  leftElbowPivot.position.set(0.145, -0.26, 0.17);
  leftShoulderPivot.add(leftElbowPivot);

  // Seamless sculpted hoodie elbow bend joint (eliminates any sleeve gap during the rare reach animation!)
  const elbowCap = materials.createEngravedMesh(new THREE.SphereGeometry(0.063, 18, 14), hoodieMatOpts, {
    outlineThickness: 0.0052,
    outlineLitColor: PALETTE.phosphorGreen,
  });
  leftElbowPivot.add(elbowCap);

  const leftForearmGeom = createSculptedLoft({
    points: [
      [0, 0, 0],
      [0.006, -0.048, 0.13],
      [-0.008, -0.062, 0.27],
    ],
    lengthSegments: 22,
    radialSegments: 20,
    profileFn: (t, theta) => {
      const r = THREE.MathUtils.lerp(0.062, 0.045, t) + Math.sin(t * 28.0 + theta * 2.0) * 0.0045;
      return { rN: r, rB: r * 0.95 };
    },
    capStart: true,
    capEnd: true,
    uvRepeatU: 2.0,
    uvRepeatV: 2.2,
  });
  leftElbowPivot.add(
    materials.createEngravedMesh(leftForearmGeom, hoodieMatOpts, {
      outlineThickness: 0.0054,
      outlineLitColor: PALETTE.phosphorGreen,
    }),
  );

  const leftWristGeom = createSculptedLoft({
    points: [
      [-0.008, -0.062, 0.26],
      [-0.014, -0.068, 0.33],
    ],
    lengthSegments: 10,
    radialSegments: 14,
    profileFn: (t) => ({
      rN: THREE.MathUtils.lerp(0.032, 0.027, t),
      rB: THREE.MathUtils.lerp(0.025, 0.020, t),
    }),
  });
  leftElbowPivot.add(
    materials.createEngravedMesh(leftWristGeom, skinMatOpts, {
      outlineThickness: 0.004,
      outlineLitColor: PALETTE.phosphorGreen,
    }),
  );

  const leftHandRig = buildSculptedHand({ side: 1, curlAmount: 0.88 });
  leftHandRig.handGroup.position.set(-0.014, -0.068, 0.33);
  leftHandRig.handGroup.rotation.set(-0.92, -0.15, 0.12);
  leftElbowPivot.add(leftHandRig.handGroup);

  return {
    root,
    chair,
    figure,
    upperBodyPivot,
    headCrownAnchor,
    rightHandRig,
    leftHandRig,
    leftShoulderPivot,
    leftElbowPivot,
    update(worldTime, twitchAmt, reachAmt) {
      const breath = Math.sin(worldTime * 1.02) * 0.5 + 0.5;
      upperBodyPivot.rotation.x = -0.012 * breath;
      upperBodyPivot.position.y = 0.52 + 0.0055 * breath;

      const twitchWave = Math.sin(worldTime * 16.0) * twitchAmt;
      rightHandRig.fingerPivots[0].rotation.x = -0.22 * twitchAmt + twitchWave * 0.08;
      rightHandRig.fingerPivots[1].rotation.x = -0.15 * twitchAmt + twitchWave * 0.06;
      rightHandRig.fingerPivots[2].rotation.x = -0.06 * twitchAmt;
      rightHandRig.handGroup.rotation.z = -0.08 + twitchAmt * 0.04;

      const rSmooth = reachAmt * reachAmt * (3 - 2 * reachAmt);
      const tremor = reachAmt > 0.35 ? Math.sin(worldTime * 19.0) * 0.025 * Math.sin(reachAmt * Math.PI) : 0;
      leftShoulderPivot.rotation.set(-0.78 * rSmooth + tremor, 0.72 * rSmooth, -0.34 * rSmooth);
      leftElbowPivot.rotation.set(-0.42 * rSmooth, 0.25 * rSmooth, 0.0);
      leftHandRig.handGroup.rotation.x = -0.92 + 0.65 * rSmooth;
    },
  };
}
