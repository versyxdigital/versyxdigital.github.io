import * as THREE from 'three';
import { PALETTE, PALETTE_HEX } from './palette.js';
import {
  createBeveledBox,
  createCoiledCable,
  createCrumpledPaper,
  createRng,
  createSculptedLoft,
  createSculptedRibbon,
} from './sculpt.js';

/**
 * Constructs the obsessively detailed retro-futuristic programmer's workspace behind the central figure:
 * - Heavy industrial programmer's desk with bevels, grommets, stitched desk mat, H-frame legs, cable tray & screw heads
 * - Articulated anglepoise desk lamp with coiled tension springs, hinges, vented shade & flickering amber cone
 * - Mechanical keyboard with 68 individually instanced sculpted keycaps + magenta Esc + coiled aviator cable + wired mouse
 * - Abandoned ceramic coffee mug with stain ring & stylised engraved rising steam
 * - Two stacks of technical books with recessed engraved page striations, ribbed spines & bookmarks
 * - Scattered handwritten notes, monitor sticky notes, crumpled paper balls & ONE surreal orbiting paper sheet
 * - Old oscillating desk fan (button base, motor housing, slowly rotating 4-blade hub, wire safety cage)
 * - Retro wedge digital alarm clock showing "03:47" running subtly backwards (with occasional burst acceleration)
 * - Thermal receipt printer feeding a long curling ribbon of itemized hours over the desk edge into the void
 * - Obsolete hardware (under-desk open PC tower with phosphor fan/LEDs, leaning PCB board, 5.25" floppies)
 * - Tangled cables cascading into darkness + ONE surreal cable floating impossibly upwards
 */
export function createEnvironment(materials, sharedUniforms) {
  const rng = createRng(34777);

  const envRoot = new THREE.Group();

  // Subtle floor grid shadow-plane anchor (mostly carbon black with faint engraved phosphor perspective lines under chair/desk)
  const floorGridGroup = new THREE.Group();
  envRoot.add(floorGridGroup);

  const gridLines = [];
  const gridRadius = 3.2;
  for (let i = -8; i <= 8; i++) {
    const p = i * 0.42;
    gridLines.push(-gridRadius, 0.001, p, gridRadius, 0.001, p);
    gridLines.push(p, 0.001, -gridRadius, p, 0.001, gridRadius);
  }
  const floorGridGeom = new THREE.BufferGeometry();
  floorGridGeom.setAttribute('position', new THREE.Float32BufferAttribute(gridLines, 3));
  const floorGridMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uColorDrain: sharedUniforms.uColorDrain,
    },
    vertexShader: `
      varying vec3 vWPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      precision highp float;
      uniform float uColorDrain;
      varying vec3 vWPos;
      void main() {
        float d = length(vWPos.xz - vec2(0.0, 0.15));
        float fade = (1.0 - smoothstep(0.85, 3.15, d)) * 0.22;
        if (fade < 0.01) discard;
        vec3 col = mix(vec3(0.0, 0.898, 0.541), vec3(0.91, 0.894, 0.863), uColorDrain);
        gl_FragColor = vec4(col, fade);
      }
    `,
  });
  floorGridGroup.add(new THREE.LineSegments(floorGridGeom, floorGridMat));

  // ============================================================================
  // DESK GROUP (angled subtly toward the camera for rich diorama legibility)
  // ============================================================================
  const deskRoot = new THREE.Group();
  deskRoot.position.set(-0.36, 0.0, -0.82);
  deskRoot.rotation.y = 0.20;
  envRoot.add(deskRoot);

  // Desktop surface group sitting right at y = 0.78 so all props place cleanly at y = 0!
  const desktopSurface = new THREE.Group();
  desktopSurface.position.set(0, 0.78, 0);
  deskRoot.add(desktopSurface);

  // Shared fine copperplate engraving presets for workspace props (rich Carbon Black negative space!)
  const deskTopOpts = {
    baseInk: PALETTE.electricBlue,
    shadowInk: PALETTE.deepViolet,
    highlightInk: PALETTE.amber,
    rimInk: PALETTE.phosphorGreen,
    hatchScale: 68.0,
    hatchAngle: 0.03,
    hatchMode: 1.0,
    inkDensity: 0.78,
    crossWeight: 0.56,
    rimStrength: 0.84,
    curvatureBoost: 0.95,
    lightResponsiveness: 0.96,
  };

  const steelOpts = {
    baseInk: PALETTE.electricBlue,
    shadowInk: PALETTE.deepViolet,
    highlightInk: PALETTE.phosphorGreen,
    rimInk: PALETTE.phosphorGreen,
    hatchScale: 88.0,
    hatchAngle: 0.30,
    hatchMode: 1.0,
    inkDensity: 0.78,
    crossWeight: 0.68,
    rimStrength: 0.88,
    curvatureBoost: 1.0,
    lightResponsiveness: 0.82,
  };

  const paperOpts = {
    baseInk: PALETTE.boneWhite,
    shadowInk: PALETTE.deepViolet,
    highlightInk: PALETTE.boneWhite,
    rimInk: PALETTE.amber,
    hatchScale: 56.0,
    hatchAngle: 0.05,
    hatchMode: 0.0,
    inkDensity: 1.24,
    crossWeight: 0.32,
    rimStrength: 0.62,
    curvatureBoost: 0.85,
    lightResponsiveness: 0.78,
    emissiveLift: 0.08,
  };

  const amberPropOpts = {
    baseInk: PALETTE.amber,
    shadowInk: PALETTE.deepViolet,
    highlightInk: PALETTE.boneWhite,
    rimInk: PALETTE.amber,
    hatchScale: 86.0,
    hatchAngle: 0.22,
    hatchMode: 1.0,
    inkDensity: 1.04,
    crossWeight: 0.62,
    rimStrength: 0.88,
    curvatureBoost: 0.95,
    lightResponsiveness: 0.95,
  };

  const magentaPropOpts = {
    baseInk: PALETTE.hotMagenta,
    shadowInk: PALETTE.deepViolet,
    highlightInk: PALETTE.boneWhite,
    rimInk: PALETTE.hotMagenta,
    hatchScale: 86.0,
    hatchAngle: 0.35,
    hatchMode: 1.0,
    inkDensity: 1.04,
    crossWeight: 0.58,
    rimStrength: 0.90,
    curvatureBoost: 0.95,
    lightResponsiveness: 0.85,
  };

  const cableOpts = {
    baseInk: PALETTE.electricBlue,
    shadowInk: PALETTE.deepViolet,
    highlightInk: PALETTE.phosphorGreen,
    rimInk: PALETTE.phosphorGreen,
    hatchScale: 54.0,
    hatchAngle: 0.15,
    hatchMode: 0.0,
    inkDensity: 0.80,
    crossWeight: 0.45,
    rimStrength: 0.88,
    curvatureBoost: 0.72,
    lightResponsiveness: 0.75,
  };

  // --- 1. INDUSTRIAL PROGRAMMER'S DESK ---
  const DESK_W = 3.38;
  const DESK_D = 1.08;
  const DESK_T = 0.048;

  const slab = materials.createEngravedMesh(createBeveledBox(DESK_W, DESK_T, DESK_D, 0.012, 2), deskTopOpts, {
    outlineThickness: 0.007,
    creases: true,
    creaseColor: PALETTE.phosphorGreen,
    creaseOpacity: 0.56,
  });
  slab.position.set(0, 0.78 - DESK_T * 0.5, 0);
  deskRoot.add(slab);

  // Recessed cable grommet collars on desktop
  for (const gx of [-0.95, 0.52]) {
    const grommet = materials.createEngravedMesh(new THREE.CylinderGeometry(0.036, 0.036, 0.008, 16), steelOpts, {
      outlineThickness: 0.003,
    });
    grommet.position.set(gx, 0.003, -0.40);
    desktopSurface.add(grommet);
  }

  // Heavy industrial box-steel H-frame legs, diagonal braces, leveling feet & corner bolt screws
  for (const sx of [-1, 1]) {
    const lx = sx * (DESK_W * 0.5 - 0.14);
    for (const sz of [-0.40, 0.40]) {
      const post = materials.createEngravedMesh(new THREE.BoxGeometry(0.056, 0.735, 0.056), steelOpts, {
        outlineThickness: 0.0055,
        creases: true,
        creaseOpacity: 0.48,
      });
      post.position.set(lx, 0.368, sz);
      deskRoot.add(post);

      // Rubber leveling foot pad
      const foot = materials.createEngravedMesh(new THREE.CylinderGeometry(0.036, 0.040, 0.018, 12), steelOpts, {
        outlineThickness: 0.003,
      });
      foot.position.set(lx, 0.009, sz);
      deskRoot.add(foot);
    }

    // Lower side rail & diagonal tension strut
    const sideRail = materials.createEngravedMesh(new THREE.BoxGeometry(0.044, 0.044, 0.84), steelOpts, {
      outlineThickness: 0.0045,
      creases: true,
      creaseOpacity: 0.42,
    });
    sideRail.position.set(lx, 0.14, 0);
    deskRoot.add(sideRail);

    const topRail = materials.createEngravedMesh(new THREE.BoxGeometry(0.044, 0.044, 0.84), steelOpts, {
      outlineThickness: 0.0045,
    });
    topRail.position.set(lx, 0.71, 0);
    deskRoot.add(topRail);

    // Tiny mounting screw heads along outer top rail
    for (let s = 0; s < 4; s++) {
      const screw = materials.createEngravedMesh(new THREE.CylinderGeometry(0.007, 0.007, 0.008, 8), amberPropOpts, {
        outline: false,
      });
      screw.rotation.z = Math.PI / 2;
      screw.position.set(lx + sx * 0.030, 0.71, -0.30 + s * 0.20);
      deskRoot.add(screw);
    }
  }

  // Rear structural crossbar & perforated under-desk cable management tray
  const rearBar = materials.createEngravedMesh(new THREE.BoxGeometry(DESK_W - 0.30, 0.044, 0.044), steelOpts, {
    outlineThickness: 0.005,
    creases: true,
    creaseOpacity: 0.42,
  });
  rearBar.position.set(0, 0.24, -0.40);
  deskRoot.add(rearBar);

  const cableTray = materials.createEngravedMesh(createBeveledBox(1.85, 0.072, 0.16, 0.008, 1), steelOpts, {
    outlineThickness: 0.0045,
    creases: true,
    creaseOpacity: 0.44,
  });
  cableTray.position.set(-0.15, 0.65, -0.38);
  deskRoot.add(cableTray);

  // Stitched dark extended desk mat under keyboard & mouse
  const deskMat = materials.createEngravedMesh(
    createBeveledBox(1.06, 0.007, 0.44, 0.005, 1),
    { ...deskTopOpts, baseInk: PALETTE.deepViolet, rimInk: PALETTE.electricBlue, inkDensity: 0.68 },
    { outlineThickness: 0.003, creases: true, creaseColor: PALETTE.electricBlue, creaseOpacity: 0.45 },
  );
  deskMat.position.set(-0.08, 0.004, 0.24);
  desktopSurface.add(deskMat);

  // --- 2. ARTICULATED ANGLEPOISE DESK LAMP (Far Left, Arching Inward) ---
  const lampGroup = new THREE.Group();
  lampGroup.position.set(-1.46, 0.0, -0.34);
  lampGroup.rotation.y = 0.56;
  desktopSurface.add(lampGroup);

  const lampBase = materials.createEngravedMesh(new THREE.CylinderGeometry(0.088, 0.105, 0.036, 22), amberPropOpts, {
    outlineThickness: 0.0055,
    creases: true,
    creaseColor: PALETTE.amber,
    creaseOpacity: 0.48,
  });
  lampBase.position.set(0, 0.018, 0);
  lampGroup.add(lampBase);

  // Red/magenta toggle rocker switch on lamp base
  const lampSwitch = materials.createEngravedMesh(new THREE.BoxGeometry(0.018, 0.016, 0.026), magentaPropOpts, {
    outlineThickness: 0.0025,
  });
  lampSwitch.position.set(0.055, 0.042, 0.025);
  lampGroup.add(lampSwitch);

  // Lower articulated twin-rod parallelogram arm + external coiled tension springs
  const lowerArmGroup = new THREE.Group();
  lowerArmGroup.position.set(0, 0.042, 0);
  lowerArmGroup.rotation.z = 0.28; // Tilts slightly back-left
  lampGroup.add(lowerArmGroup);

  for (const offsetZ of [-0.018, 0.018]) {
    const rod = materials.createEngravedMesh(new THREE.CylinderGeometry(0.007, 0.007, 0.48, 8), steelOpts, {
      outlineThickness: 0.0028,
    });
    rod.position.set(0, 0.24, offsetZ);
    lowerArmGroup.add(rod);
  }
  const spring1 = materials.createEngravedMesh(
    createCoiledCable(new THREE.Vector3(-0.022, 0.06, 0), new THREE.Vector3(-0.022, 0.28, 0), {
      turns: 16,
      coilRadius: 0.011,
      wireRadius: 0.0026,
      sag: 0,
    }),
    amberPropOpts,
    { outline: false },
  );
  lowerArmGroup.add(spring1);

  // Articulated elbow hinge with wingnut screw
  const elbowJoint = new THREE.Group();
  elbowJoint.position.set(0, 0.48, 0);
  lowerArmGroup.add(elbowJoint);

  const elbowDisk = materials.createEngravedMesh(new THREE.CylinderGeometry(0.026, 0.026, 0.046, 14), amberPropOpts, {
    outlineThickness: 0.0035,
  });
  elbowDisk.rotation.x = Math.PI / 2;
  elbowJoint.add(elbowDisk);

  // Upper articulated arm arching gracefully forward over the desk
  const upperArmGroup = new THREE.Group();
  upperArmGroup.rotation.z = -1.26;
  elbowJoint.add(upperArmGroup);

  for (const offsetZ of [-0.014, 0.014]) {
    const uRod = materials.createEngravedMesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.52, 8), steelOpts, {
      outlineThickness: 0.0028,
    });
    uRod.position.set(0, 0.26, offsetZ);
    upperArmGroup.add(uRod);
  }
  const spring2 = materials.createEngravedMesh(
    createCoiledCable(new THREE.Vector3(0.02, 0.04, 0), new THREE.Vector3(0.02, 0.24, 0), {
      turns: 14,
      coilRadius: 0.0095,
      wireRadius: 0.0024,
      sag: 0,
    }),
    amberPropOpts,
    { outline: false },
  );
  upperArmGroup.add(spring2);

  // Conical vented metal shade + glowing warm amber filament bulb aimed warmly down over desk clutter
  const shadeGroup = new THREE.Group();
  shadeGroup.position.set(0, 0.52, 0);
  shadeGroup.rotation.z = -1.32;
  upperArmGroup.add(shadeGroup);

  const shadeCap = materials.createEngravedMesh(new THREE.CylinderGeometry(0.036, 0.052, 0.068, 18), amberPropOpts, {
    outlineThickness: 0.0045,
  });
  shadeCap.position.set(0, 0.04, 0);
  shadeGroup.add(shadeCap);

  const shadeBell = materials.createEngravedMesh(
    new THREE.CylinderGeometry(0.052, 0.135, 0.165, 24, 1, true),
    { ...amberPropOpts, side: THREE.DoubleSide },
    { outlineThickness: 0.0055, creases: true, creaseColor: PALETTE.amber, creaseOpacity: 0.48 },
  );
  shadeBell.position.set(0, -0.072, 0);
  shadeGroup.add(shadeBell);

  const bulbMat = new THREE.MeshBasicMaterial({ color: PALETTE.boneWhite });
  const bulbMesh = new THREE.Mesh(new THREE.SphereGeometry(0.042, 16, 14), bulbMat);
  bulbMesh.position.set(0, -0.095, 0);
  shadeGroup.add(bulbMesh);

  // Subtle volumetric amber lamp light cone (delicate engraved rim rays, very restrained)
  const coneMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uIntensity: sharedUniforms.uLampIntensity,
      uColorDrain: sharedUniforms.uColorDrain,
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      precision highp float;
      uniform float uIntensity;
      uniform float uColorDrain;
      varying vec2 vUv;
      void main() {
        float fade = pow(vUv.y, 1.8) * (1.0 - smoothstep(0.88, 1.0, vUv.y));
        float rays = 0.72 + 0.28 * sin(vUv.x * 62.83);
        float alpha = fade * rays * 0.065 * clamp(uIntensity, 0.0, 1.3);
        vec3 col = mix(vec3(0.96, 0.627, 0.0), vec3(0.91, 0.894, 0.863), uColorDrain);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const lampConeMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.56, 0.82, 24, 1, true), coneMat);
  lampConeMesh.position.set(0, -0.52, 0);
  shadeGroup.add(lampConeMesh);

  // --- 3. MECHANICAL KEYBOARD (68 INDIVIDUALLY INSTANCED KEYCAPS) & WIRED MOUSE ---
  const kbGroup = new THREE.Group();
  kbGroup.position.set(-0.24, 0.008, 0.24);
  kbGroup.rotation.y = 0.05;
  desktopSurface.add(kbGroup);

  // Chunky wedge retro-mechanical keyboard housing
  const kbBody = materials.createEngravedMesh(createBeveledBox(0.42, 0.032, 0.155, 0.008, 2), steelOpts, {
    outlineThickness: 0.0045,
    creases: true,
    creaseColor: PALETTE.phosphorGreen,
    creaseOpacity: 0.54,
  });
  kbBody.position.set(0, 0.016, 0);
  kbBody.rotation.x = 0.09;
  kbGroup.add(kbBody);

  // Sculpted tapered keycap geometry instanced across 5 authentic mechanical rows!
  const keycapGeom = new THREE.CylinderGeometry(0.0072, 0.0095, 0.013, 4);
  keycapGeom.rotateY(Math.PI / 4);
  keycapGeom.scale(1.15, 1.0, 1.15);

  const keyTransforms = [];
  const rows = [
    { z: -0.048, cols: 14, widths: null },
    { z: -0.024, cols: 14, widths: null },
    { z: 0.000, cols: 13, widths: { 12: 2.0 } }, // Wide Enter key
    { z: 0.024, cols: 12, widths: { 0: 1.7, 11: 2.1 } }, // Shift keys
    { z: 0.048, cols: 8, widths: { 3: 5.4 } }, // Wide Spacebar
  ];

  const _kMat = new THREE.Matrix4();
  const _kPos = new THREE.Vector3();
  const _kQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.09, 0, 0));
  const _kScale = new THREE.Vector3();

  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    let cursorX = -0.175;
    for (let c = 0; c < row.cols; c++) {
      const unitW = row.widths && row.widths[c] ? row.widths[c] : 1.0;
      const step = 0.0252 * unitW;
      const cx = cursorX + step * 0.5;
      const y = 0.036 - row.z * 0.09 + (r === 0 ? 0.003 : 0);
      // Skip Esc and Enter for separate vivid magenta/amber hero keycaps!
      if (!(r === 0 && c === 0) && !(r === 2 && c === 12)) {
        keyTransforms.push({ x: cx, y, z: row.z, sx: unitW * 0.92 });
      }
      cursorX += step;
    }
  }

  const keycapMat = materials.createEngravingMaterial({
    baseInk: PALETTE.boneWhite,
    shadowInk: PALETTE.deepViolet,
    highlightInk: PALETTE.amber,
    rimInk: PALETTE.phosphorGreen,
    hatchScale: 38.0,
    hatchMode: 1.0,
    inkDensity: 1.05,
    crossWeight: 0.38,
    rimStrength: 0.72,
    lightResponsiveness: 0.92,
  });
  const keyInstances = new THREE.InstancedMesh(keycapGeom, keycapMat, keyTransforms.length);
  keyTransforms.forEach((k, i) => {
    _kPos.set(k.x, k.y, k.z);
    _kScale.set(k.sx, 1.0, 0.92);
    _kMat.compose(_kPos, _kQuat, _kScale);
    keyInstances.setMatrixAt(i, _kMat);
  });
  keyInstances.instanceMatrix.needsUpdate = true;
  kbGroup.add(keyInstances);

  // Hot-magenta ESC key & Amber ENTER key (deliberate micro-accents!)
  const escKey = materials.createEngravedMesh(keycapGeom, magentaPropOpts, { outlineThickness: 0.0022 });
  escKey.position.set(-0.162, 0.043, -0.048);
  escKey.rotation.x = 0.09;
  kbGroup.add(escKey);

  const enterKey = materials.createEngravedMesh(keycapGeom, amberPropOpts, { outlineThickness: 0.0022 });
  enterKey.position.set(0.156, 0.036, 0.0);
  enterKey.scale.set(1.85, 1.0, 0.92);
  enterKey.rotation.x = 0.09;
  kbGroup.add(enterKey);

  // Coiled custom aviator keyboard cable curving toward the back
  const kbCoil = materials.createEngravedMesh(
    createCoiledCable(new THREE.Vector3(-0.34, 0.022, 0.14), new THREE.Vector3(-0.12, 0.022, 0.06), {
      turns: 24,
      coilRadius: 0.013,
      wireRadius: 0.0038,
      sag: 0.01,
    }),
    magentaPropOpts,
    { outlineThickness: 0.0025 },
  );
  desktopSurface.add(kbCoil);

  // Wired retro sculpted mouse + trailing cord
  const mouseGroup = new THREE.Group();
  mouseGroup.position.set(0.18, 0.008, 0.26);
  mouseGroup.rotation.y = -0.14;
  desktopSurface.add(mouseGroup);

  const mouseGeom = createSculptedLoft({
    points: [
      [0, 0.014, -0.048],
      [0, 0.024, -0.008],
      [0, 0.021, 0.032],
      [0, 0.012, 0.056],
    ],
    lengthSegments: 14,
    radialSegments: 16,
    initialNormal: new THREE.Vector3(1, 0, 0),
    profileFn: (t, theta) => {
      const w = 0.032 * Math.sin(THREE.MathUtils.clamp(t * 0.85 + 0.1, 0.08, 0.95) * Math.PI);
      const h = THREE.MathUtils.lerp(0.014, 0.018, Math.sin(t * Math.PI));
      return { rN: w, rB: Math.sin(theta) < 0 ? h * 0.45 : h };
    },
    capStart: true,
    capEnd: true,
  });
  mouseGroup.add(materials.createEngravedMesh(mouseGeom, steelOpts, { outlineThickness: 0.0035 }));

  const scrollWheel = materials.createEngravedMesh(new THREE.CylinderGeometry(0.006, 0.006, 0.007, 10), amberPropOpts, {
    outline: false,
  });
  scrollWheel.rotation.z = Math.PI / 2;
  scrollWheel.position.set(0, 0.031, -0.022);
  mouseGroup.add(scrollWheel);

  // --- 4. ABANDONED COFFEE MUG, STAIN RING & ENGRAVED RISING STEAM ---
  const mugGroup = new THREE.Group();
  mugGroup.position.set(-0.78, 0.0, 0.28);
  mugGroup.rotation.y = 0.62;
  desktopSurface.add(mugGroup);

  // Dried coffee stain ring on desktop
  const stainRing = new THREE.Mesh(
    new THREE.RingGeometry(0.042, 0.052, 24),
    new THREE.MeshBasicMaterial({ color: PALETTE.amber, transparent: true, opacity: 0.28, side: THREE.DoubleSide }),
  );
  stainRing.rotation.x = -Math.PI / 2;
  stainRing.position.set(0.022, 0.002, 0.014);
  mugGroup.add(stainRing);

  const mugBody = materials.createEngravedMesh(new THREE.CylinderGeometry(0.044, 0.041, 0.098, 22), paperOpts, {
    outlineThickness: 0.0042,
    outlineLitColor: PALETTE.amber,
  });
  mugBody.position.set(0, 0.049, 0);
  mugGroup.add(mugBody);

  // Dark coffee liquid meniscus inside mug rim
  const coffeeDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.038, 18),
    new THREE.MeshBasicMaterial({ color: PALETTE.carbonBlack }),
  );
  coffeeDisc.rotation.x = -Math.PI / 2;
  coffeeDisc.position.set(0, 0.092, 0);
  mugGroup.add(coffeeDisc);

  // Sculpted D-handle
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.042, 0.078, 0),
    new THREE.Vector3(0.074, 0.072, 0),
    new THREE.Vector3(0.074, 0.026, 0),
    new THREE.Vector3(0.040, 0.022, 0),
  ]);
  mugGroup.add(
    materials.createEngravedMesh(new THREE.TubeGeometry(handleCurve, 14, 0.0075, 8, false), paperOpts, {
      outlineThickness: 0.003,
    }),
  );

  // Delicate engraved curling steam ribbons rising from the forgotten mug
  const steamMat = materials.createSteamMaterial();
  for (let s = 0; s < 2; s++) {
    const steamGeom = new THREE.PlaneGeometry(0.072, 0.44, 6, 22);
    steamGeom.translate(0, 0.22, 0);
    const steamMesh = new THREE.Mesh(steamGeom, steamMat);
    steamMesh.position.set((s - 0.5) * 0.015, 0.096, 0);
    steamMesh.rotation.y = s * 1.1 + 0.3;
    mugGroup.add(steamMesh);
  }

  // --- 5. TWO UNEVEN STACKS OF TECHNICAL BOOKS WITH INDIVIDUAL PAGE STRIATIONS ---
  function buildBookStack(specs, basePos) {
    const stack = new THREE.Group();
    stack.position.copy(basePos);
    desktopSurface.add(stack);

    let y = 0;
    for (let i = 0; i < specs.length; i++) {
      const b = specs[i];
      const book = new THREE.Group();
      book.position.set(b.dx || 0, y + b.h * 0.5, b.dz || 0);
      book.rotation.y = b.rot;

      // Hardcover jacket (overhanging top, bottom & spine)
      const coverMatOpts =
        b.accent === 'magenta'
          ? magentaPropOpts
          : b.accent === 'amber'
            ? amberPropOpts
            : { ...steelOpts, baseInk: PALETTE.electricBlue };

      const topBoard = materials.createEngravedMesh(createBeveledBox(b.w, 0.007, b.d, 0.002, 1), coverMatOpts, {
        outlineThickness: 0.0035,
        creases: true,
        creaseOpacity: 0.45,
      });
      topBoard.position.set(0, b.h * 0.5 - 0.0035, 0);
      book.add(topBoard);

      const botBoard = materials.createEngravedMesh(createBeveledBox(b.w, 0.007, b.d, 0.002, 1), coverMatOpts, {
        outlineThickness: 0.003,
      });
      botBoard.position.set(0, -b.h * 0.5 + 0.0035, 0);
      book.add(botBoard);

      const spine = materials.createEngravedMesh(createBeveledBox(0.012, b.h, b.d, 0.004, 2), coverMatOpts, {
        outlineThickness: 0.0035,
      });
      spine.position.set(-b.w * 0.5 + 0.004, 0, 0);
      book.add(spine);

      // Recessed page block with fine horizontal engraved page striations!
      const pages = materials.createEngravedMesh(
        new THREE.BoxGeometry(b.w - 0.016, b.h - 0.014, b.d - 0.014),
        { ...paperOpts, hatchScale: 92.0, hatchAngle: 0.0, hatchMode: 1.0, crossWeight: 0.1 },
        { outlineThickness: 0.0025 },
      );
      pages.position.set(0.005, 0, 0);
      book.add(pages);

      // Optional protruding ribbon bookmark / sticky tab
      if (b.bookmark) {
        const tab = materials.createEngravedMesh(
          new THREE.BoxGeometry(0.045, 0.003, 0.022),
          b.bookmark === 'magenta' ? magentaPropOpts : amberPropOpts,
          { outline: false },
        );
        tab.position.set(b.w * 0.5 + 0.012, 0.002, b.d * 0.18);
        tab.rotation.y = 0.22;
        book.add(tab);
      }

      stack.add(book);
      y += b.h;
    }
    return stack;
  }

  // Left technical reference stack (Compilers, Graphics, OS, Signals)
  buildBookStack(
    [
      { w: 0.26, h: 0.052, d: 0.20, rot: 0.18, accent: 'blue' },
      { w: 0.24, h: 0.046, d: 0.18, rot: -0.08, dx: 0.01, accent: 'amber', bookmark: 'magenta' },
      { w: 0.25, h: 0.040, d: 0.19, rot: 0.26, dz: -0.01, accent: 'blue' },
      { w: 0.22, h: 0.036, d: 0.16, rot: -0.22, dx: -0.01, accent: 'magenta', bookmark: 'amber' },
      { w: 0.20, h: 0.030, d: 0.15, rot: 0.06, accent: 'blue' },
    ],
    new THREE.Vector3(-1.26, 0.0, 0.25),
  );

  // Right-back stack propping up a leaning exposed PCB
  buildBookStack(
    [
      { w: 0.24, h: 0.048, d: 0.19, rot: -0.22, accent: 'blue' },
      { w: 0.23, h: 0.042, d: 0.18, rot: 0.12, accent: 'amber', bookmark: 'magenta' },
      { w: 0.21, h: 0.035, d: 0.16, rot: -0.05, accent: 'blue' },
    ],
    new THREE.Vector3(1.36, 0.0, -0.24),
  );

  // --- 6. SCATTERED HANDWRITTEN NOTES, CRUMPLED PAPERS & SURREAL ORBITING PAGE ---
  // Scattered flat/slightly curled handwritten notes on desk
  const noteConfigs = [
    { x: -0.62, z: 0.04, rot: 0.34, w: 0.18, d: 0.24 },
    { x: -0.58, z: 0.08, rot: -0.22, w: 0.17, d: 0.22 },
    { x: 0.42, z: 0.06, rot: 0.58, w: 0.16, d: 0.21 },
    { x: -0.96, z: 0.38, rot: -0.45, w: 0.14, d: 0.18 },
  ];
  const noteSheets = [];
  noteConfigs.forEach((n, idx) => {
    const geom = new THREE.PlaneGeometry(n.w, n.d, 6, 8);
    geom.rotateX(-Math.PI / 2);
    const pos = geom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const pz = pos.getZ(i);
      // Subtle lifted corner curl
      const curl = Math.max(0, (px / n.w + 0.5) * (pz / n.d + 0.5) - 0.55) * 0.028;
      pos.setY(i, curl);
    }
    geom.computeVertexNormals();
    const sheet = materials.createEngravedMesh(
      geom,
      { ...paperOpts, hatchScale: 48.0, side: THREE.DoubleSide },
      { outlineThickness: 0.0022 },
    );
    sheet.position.set(n.x, 0.004 + idx * 0.002, n.z);
    sheet.rotation.y = n.rot;
    desktopSurface.add(sheet);
    noteSheets.push(sheet);
  });

  // Occasional liftable note (rises briefly in a mysterious draft during occasional events)
  const liftableNote = noteSheets[2];
  const liftableNoteBaseY = liftableNote.position.y;

  // Faceted crumpled paper balls scattered across desk & floor
  const crumplePositions = [
    { parent: desktopSurface, x: -0.98, y: 0.038, z: 0.08, r: 0.040 },
    { parent: desktopSurface, x: 0.02, y: 0.034, z: 0.44, r: 0.035 },
    { parent: desktopSurface, x: 0.72, y: 0.036, z: 0.08, r: 0.038 },
    { parent: deskRoot, x: -0.68, y: 0.042, z: 0.62, r: 0.044 },
    { parent: deskRoot, x: 0.54, y: 0.038, z: 0.74, r: 0.040 },
    { parent: deskRoot, x: -1.45, y: 0.040, z: 0.48, r: 0.042 },
  ];
  crumplePositions.forEach((c, idx) => {
    const mesh = materials.createEngravedMesh(createCrumpledPaper(c.r, idx * 3.1 + 1), paperOpts, {
      outlineThickness: 0.0032,
      creases: true,
      creaseColor: PALETTE.carbonBlack,
      creaseOpacity: 0.65,
    });
    mesh.position.set(c.x, c.y, c.z);
    mesh.rotation.set(idx * 1.1, idx * 2.3, idx * 0.7);
    c.parent.add(mesh);
  });

  // SURREAL DETAIL #1: A single curling page of code slowly orbiting the workspace in zero-G!
  const orbitPaperGeom = createSculptedRibbon({
    points: [
      [-0.08, 0.0, -0.02],
      [-0.02, 0.025, 0.01],
      [0.05, 0.015, -0.01],
      [0.10, -0.025, 0.02],
    ],
    lengthSegments: 14,
    widthSegments: 8,
    widthFn: () => 0.145,
    curlFn: (t, s) => Math.sin(t * Math.PI) * 0.022 * s,
  });
  const orbitingPaper = materials.createEngravedMesh(
    orbitPaperGeom,
    { ...paperOpts, rimInk: PALETTE.phosphorGreen, side: THREE.DoubleSide },
    { outlineThickness: 0.0032, outlineLitColor: PALETTE.phosphorGreen },
  );
  desktopSurface.add(orbitingPaper);

  // --- 7. OLD OSCILLATING DESK FAN (Right Desk Corner) ---
  const fanGroup = new THREE.Group();
  fanGroup.position.set(1.36, 0.0, 0.22);
  fanGroup.rotation.y = -0.55;
  desktopSurface.add(fanGroup);

  const fanBase = materials.createEngravedMesh(new THREE.CylinderGeometry(0.072, 0.098, 0.042, 20), steelOpts, {
    outlineThickness: 0.0045,
    creases: true,
    creaseOpacity: 0.48,
  });
  fanBase.position.set(0, 0.021, 0);
  fanGroup.add(fanBase);

  // 3 retro push-buttons on fan base
  for (let b = 0; b < 3; b++) {
    const btn = materials.createEngravedMesh(
      new THREE.BoxGeometry(0.016, 0.014, 0.018),
      b === 1 ? amberPropOpts : paperOpts,
      { outline: false },
    );
    btn.position.set((b - 1) * 0.024, 0.044, 0.058);
    fanGroup.add(btn);
  }

  const fanNeck = materials.createEngravedMesh(new THREE.CylinderGeometry(0.016, 0.022, 0.16, 12), steelOpts, {
    outlineThickness: 0.0035,
  });
  fanNeck.position.set(0, 0.11, -0.015);
  fanNeck.rotation.x = 0.16;
  fanGroup.add(fanNeck);

  // Oscillating head pivot
  const fanOscPivot = new THREE.Group();
  fanOscPivot.position.set(0, 0.23, -0.01);
  fanGroup.add(fanOscPivot);

  const motorPod = materials.createEngravedMesh(new THREE.CylinderGeometry(0.042, 0.048, 0.11, 16), steelOpts, {
    outlineThickness: 0.004,
  });
  motorPod.rotation.x = Math.PI / 2;
  motorPod.position.set(0, 0, -0.045);
  fanOscPivot.add(motorPod);

  // Slowly rotating 4-blade propeller hub
  const fanBladesPivot = new THREE.Group();
  fanBladesPivot.position.set(0, 0, 0.028);
  fanOscPivot.add(fanBladesPivot);

  const bladeHub = materials.createEngravedMesh(new THREE.CylinderGeometry(0.026, 0.026, 0.024, 14), amberPropOpts, {
    outlineThickness: 0.003,
  });
  bladeHub.rotation.x = Math.PI / 2;
  fanBladesPivot.add(bladeHub);

  const bladeGeom = createBeveledBox(0.058, 0.118, 0.005, 0.002, 1);
  for (let b = 0; b < 4; b++) {
    const bladeHolder = new THREE.Group();
    bladeHolder.rotation.z = (b / 4) * Math.PI * 2;
    const blade = materials.createEngravedMesh(bladeGeom, amberPropOpts, { outlineThickness: 0.0025 });
    blade.position.set(0, 0.072, 0);
    blade.rotation.y = 0.36;
    bladeHolder.add(blade);
    fanBladesPivot.add(bladeHolder);
  }

  // Concentric wire safety cage rings & radial spokes
  for (const [r, z] of [
    [0.155, 0.025],
    [0.142, 0.058],
    [0.105, 0.068],
    [0.062, 0.074],
    [0.142, -0.014],
  ]) {
    const ring = materials.createEngravedMesh(new THREE.TorusGeometry(r, 0.0032, 6, 28), steelOpts, { outline: false });
    ring.position.set(0, 0, z);
    fanOscPivot.add(ring);
  }
  for (let s = 0; s < 8; s++) {
    const ang = (s / 8) * Math.PI * 2;
    const strutCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(ang) * 0.025, Math.sin(ang) * 0.025, 0.075),
      new THREE.Vector3(Math.cos(ang) * 0.145, Math.sin(ang) * 0.145, 0.058),
      new THREE.Vector3(Math.cos(ang) * 0.155, Math.sin(ang) * 0.155, 0.025),
      new THREE.Vector3(Math.cos(ang) * 0.135, Math.sin(ang) * 0.135, -0.015),
    ]);
    fanOscPivot.add(
      materials.createEngravedMesh(new THREE.TubeGeometry(strutCurve, 12, 0.0024, 5, false), steelOpts, {
        outline: false,
      }),
    );
  }

  // --- 8. SMALL DIGITAL ALARM CLOCK (03:47 RUNNING BACKWARDS / OCCASIONALLY ACCELERATING) ---
  // Placed cleanly on unobstructed front-left-center desk angled toward viewer so "03:47" glows legibly!
  const clockGroup = new THREE.Group();
  clockGroup.position.set(-0.58, 0.0, 0.34);
  clockGroup.rotation.y = 0.24;
  desktopSurface.add(clockGroup);

  const clockBody = materials.createEngravedMesh(createBeveledBox(0.165, 0.078, 0.095, 0.012, 2), steelOpts, {
    outlineThickness: 0.004,
    creases: true,
    creaseOpacity: 0.5,
  });
  clockBody.position.set(0, 0.039, 0);
  clockGroup.add(clockBody);

  // Top snooze bar
  const snoozeBar = materials.createEngravedMesh(new THREE.BoxGeometry(0.105, 0.012, 0.032), magentaPropOpts, {
    outlineThickness: 0.0022,
  });
  snoozeBar.position.set(0, 0.082, -0.005);
  clockGroup.add(snoozeBar);

  // Crisp glowing LED alarm clock canvas face ("03:47:XX")
  const clockCanvas = document.createElement('canvas');
  clockCanvas.width = 256;
  clockCanvas.height = 96;
  const clockCtx = clockCanvas.getContext('2d');
  const clockTex = new THREE.CanvasTexture(clockCanvas);
  clockTex.colorSpace = THREE.SRGBColorSpace;
  const clockFaceMat = new THREE.MeshBasicMaterial({ map: clockTex });
  const clockFace = new THREE.Mesh(new THREE.PlaneGeometry(0.142, 0.054), clockFaceMat);
  clockFace.position.set(0, 0.041, 0.049);
  clockGroup.add(clockFace);

  let clockVirtualSeconds = 3 * 3600 + 47 * 60 + 58; // Starts right at 03:47:58 and ticks BACKWARDS!
  let lastClockStr = '';

  function updateClockFace(dt, timeScale, accelBoost, colorDrain) {
    // Runs subtly backwards (-1x normally, bursts faster during occasional clock acceleration!)
    clockVirtualSeconds -= dt * timeScale * (1.0 + accelBoost * 42.0);
    if (clockVirtualSeconds < 3 * 3600 + 40 * 60) {
      clockVirtualSeconds = 3 * 3600 + 47 * 60 + 59; // Quietly keeps circling 03:47 AM
    }
    const total = Math.max(0, Math.floor(clockVirtualSeconds));
    const hh = String(Math.floor(total / 3600) % 24).padStart(2, '0');
    const mm = String(Math.floor((total % 3600) / 60)).padStart(2, '0');
    const ss = String(total % 60).padStart(2, '0');
    const colon = Math.floor(clockVirtualSeconds * 2) % 2 === 0 ? ':' : ' ';
    const key = `${hh}${colon}${mm}:${ss}|${accelBoost > 0.2 ? 1 : 0}|${colorDrain > 0.5 ? 1 : 0}`;
    if (key === lastClockStr) return;
    lastClockStr = key;

    clockCtx.fillStyle = PALETTE_HEX.carbonBlack;
    clockCtx.fillRect(0, 0, 256, 96);
    clockCtx.strokeStyle = colorDrain > 0.5 ? PALETTE_HEX.boneWhite : PALETTE_HEX.hotMagenta;
    clockCtx.lineWidth = 2;
    clockCtx.strokeRect(4, 4, 248, 88);

    clockCtx.fillStyle =
      colorDrain > 0.5 ? PALETTE_HEX.boneWhite : accelBoost > 0.2 ? PALETTE_HEX.hotMagenta : PALETTE_HEX.amber;
    clockCtx.font = '700 50px "IBM Plex Mono", monospace';
    clockCtx.textAlign = 'center';
    clockCtx.textBaseline = 'middle';
    clockCtx.fillText(`${hh}${colon}${mm}`, 108, 52);

    clockCtx.font = '600 24px "IBM Plex Mono", monospace';
    clockCtx.fillStyle = colorDrain > 0.5 ? PALETTE_HEX.boneWhite : PALETTE_HEX.hotMagenta;
    clockCtx.fillText(ss, 214, 58);

    clockCtx.font = '600 13px "IBM Plex Mono", monospace';
    clockCtx.fillText('AM', 214, 28);

    clockTex.needsUpdate = true;
  }

  // --- 9. THERMAL RECEIPT PRINTER & SLOWLY UNRAVELLING RECEIPT PAPER RIBBON ---
  // Perched cleanly on far-right front desk lip so the ribbon cascades freely into the open dark void!
  const printerGroup = new THREE.Group();
  printerGroup.position.set(1.18, 0.0, 0.42);
  printerGroup.rotation.y = -0.18;
  desktopSurface.add(printerGroup);

  const printerBody = materials.createEngravedMesh(createBeveledBox(0.18, 0.12, 0.20, 0.014, 2), steelOpts, {
    outlineThickness: 0.0045,
    creases: true,
    creaseOpacity: 0.52,
  });
  printerBody.position.set(0, 0.06, 0);
  printerGroup.add(printerBody);

  const printerLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.014, 0.008, 0.008),
    new THREE.MeshBasicMaterial({ color: PALETTE.phosphorGreen }),
  );
  printerLed.position.set(0.062, 0.095, 0.102);
  printerGroup.add(printerLed);

  // Live procedural receipt canvas printing itemized borrowed hours!
  const receiptCanvas = document.createElement('canvas');
  receiptCanvas.width = 160;
  receiptCanvas.height = 640;
  const receiptCtx = receiptCanvas.getContext('2d');
  const receiptTex = new THREE.CanvasTexture(receiptCanvas);
  receiptTex.wrapS = THREE.ClampToEdgeWrapping;
  receiptTex.wrapT = THREE.RepeatWrapping;
  receiptTex.colorSpace = THREE.SRGBColorSpace;

  const receiptLines = [
    '01:14  REFACTOR     -1H',
    '01:48  BUILD FAIL   -1H',
    '02:05  COFFEE #4    -0H',
    '02:29  JUST 1 FIX   -1H',
    '02:51  MEMORY LEAK  -1H',
    '03:12  SILENCE      -1H',
    '03:33  TIME DEBT    -1H',
    '03:47  BORROWED     -1H',
    '-----------------------',
    'BALANCE:   INSUFFICIENT',
    'INTEREST:   COMPOUNDING',
    'NO REVERSAL PERMITTED  ',
    '03:47  PROCESS ALIVE   ',
    '03:47  DO NOT STOP     ',
    '03:47  ONE MORE COMMIT ',
    '03:47  SLEEP DEFERRED  ',
  ];

  function paintReceiptCanvas() {
    receiptCtx.fillStyle = PALETTE_HEX.boneWhite;
    receiptCtx.fillRect(0, 0, 160, 640);

    // Subtle engraved paper margins
    receiptCtx.strokeStyle = 'rgba(16, 16, 18, 0.25)';
    receiptCtx.setLineDash([4, 4]);
    receiptCtx.beginPath();
    receiptCtx.moveTo(8, 0);
    receiptCtx.lineTo(8, 640);
    receiptCtx.moveTo(152, 0);
    receiptCtx.lineTo(152, 640);
    receiptCtx.stroke();
    receiptCtx.setLineDash([]);

    receiptCtx.font = '600 10.5px "IBM Plex Mono", monospace';
    receiptCtx.textAlign = 'left';
    for (let i = 0; i < 32; i++) {
      const text = receiptLines[i % receiptLines.length];
      receiptCtx.fillStyle = text.includes('BORROWED') || text.includes('DEBT') ? PALETTE_HEX.hotMagenta : PALETTE_HEX.carbonBlack;
      receiptCtx.fillText(text, 12, 18 + i * 20);
    }
    receiptTex.needsUpdate = true;
  }
  paintReceiptCanvas();

  // Long graceful S-curling ribbon of thermal paper cascading off the front lip of the desk into the dark void!
  const receiptRibbonGeom = createSculptedRibbon({
    points: [
      [0.0, 0.122, 0.01],
      [0.0, 0.145, 0.09],
      [0.015, 0.08, 0.18],
      [0.032, -0.14, 0.24],
      [-0.012, -0.44, 0.28],
      [0.045, -0.74, 0.34],
      [0.018, -0.96, 0.26],
    ],
    lengthSegments: 42,
    widthSegments: 6,
    initialNormal: new THREE.Vector3(1, 0, 0),
    widthFn: () => 0.092,
    curlFn: (t, s) => Math.sin(t * 7.5) * 0.014 * (s * s),
    twistFn: (t) => Math.sin(t * 5.0) * 0.28,
  });

  const receiptMat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      uMap: { value: receiptTex },
      uScroll: { value: 0.0 },
      uColorDrain: sharedUniforms.uColorDrain,
      uFlamePos: sharedUniforms.uFlamePos,
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWPos;
      varying vec3 vWN;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWPos = wp.xyz;
        vWN = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      precision highp float;
      uniform sampler2D uMap;
      uniform float uScroll;
      uniform float uColorDrain;
      uniform vec3 uFlamePos;
      varying vec2 vUv;
      varying vec3 vWPos;
      varying vec3 vWN;
      void main() {
        vec2 uv = vec2(vUv.x, fract(vUv.y * 1.4 - uScroll));
        vec3 tex = texture2D(uMap, uv).rgb;
        vec3 N = normalize(vWN);
        if (!gl_FrontFacing) N = -N;
        float lit = clamp(dot(N, normalize(uFlamePos - vWPos)) * 0.45 + 0.65, 0.3, 1.0);
        vec3 col = tex * lit;
        // Fade gracefully into carbon black as the ribbon trails deep into the abyss
        float fade = smoothstep(-0.08, -0.36, vWPos.y);
        col = mix(col, vec3(0.0627, 0.0627, 0.0706), fade);
        if (uColorDrain > 0.001) {
          float g = dot(col, vec3(0.299, 0.587, 0.114));
          col = mix(col, mix(vec3(0.0627, 0.0627, 0.0706), vec3(0.91, 0.894, 0.863), smoothstep(0.08, 0.85, g)), uColorDrain);
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const receiptMesh = new THREE.Mesh(receiptRibbonGeom, receiptMat);
  printerGroup.add(receiptMesh);

  // --- 10. OBSOLETE COMPUTER HARDWARE (UNDER-DESK TOWER, PCB BOARD, 5.25" FLOPPIES) ---
  // Vintage open-chassis workstation tower under the left side of the desk
  const tower = new THREE.Group();
  tower.position.set(-1.12, 0.0, -0.05);
  tower.rotation.y = 0.16;
  deskRoot.add(tower);

  const towerChassis = materials.createEngravedMesh(createBeveledBox(0.24, 0.54, 0.48, 0.014, 2), steelOpts, {
    outlineThickness: 0.006,
    creases: true,
    creaseOpacity: 0.52,
  });
  towerChassis.position.set(0, 0.27, 0);
  tower.add(towerChassis);

  // Front drive bays, horizontal vent louvers & glowing phosphor/magenta status LEDs
  for (let d = 0; d < 3; d++) {
    const drive = materials.createEngravedMesh(new THREE.BoxGeometry(0.18, 0.048, 0.014), deskTopOpts, {
      outlineThickness: 0.0025,
    });
    drive.position.set(0, 0.45 - d * 0.062, 0.244);
    tower.add(drive);
  }
  for (let v = 0; v < 7; v++) {
    const slot = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.007, 0.008),
      new THREE.MeshBasicMaterial({ color: PALETTE.carbonBlack }),
    );
    slot.position.set(0, 0.22 - v * 0.022, 0.244);
    tower.add(slot);
  }
  const towerLedGreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.016, 0.010, 0.008),
    new THREE.MeshBasicMaterial({ color: PALETTE.phosphorGreen }),
  );
  towerLedGreen.position.set(-0.072, 0.275, 0.245);
  tower.add(towerLedGreen);

  const towerLedAmber = new THREE.Mesh(
    new THREE.BoxGeometry(0.016, 0.010, 0.008),
    new THREE.MeshBasicMaterial({ color: PALETTE.amber }),
  );
  towerLedAmber.position.set(-0.044, 0.275, 0.245);
  tower.add(towerLedAmber);

  // Leaning exposed retro PCB circuit board against the right book stack
  const pcbGroup = new THREE.Group();
  pcbGroup.position.set(1.24, 0.092, -0.22);
  pcbGroup.rotation.set(-0.22, -0.35, 0.12);
  desktopSurface.add(pcbGroup);

  const pcbPlate = materials.createEngravedMesh(
    new THREE.BoxGeometry(0.18, 0.19, 0.006),
    { ...steelOpts, baseInk: PALETTE.phosphorGreen, hatchScale: 108.0, inkDensity: 0.92 },
    { outlineThickness: 0.0028, creases: true, creaseColor: PALETTE.phosphorGreen, creaseOpacity: 0.55 },
  );
  pcbGroup.add(pcbPlate);

  // DIP chips & capacitors on the exposed PCB
  for (const [cx, cy, cw, ch] of [
    [-0.04, 0.03, 0.045, 0.022],
    [0.04, 0.04, 0.036, 0.036],
    [-0.02, -0.04, 0.062, 0.024],
    [0.05, -0.03, 0.024, 0.038],
  ]) {
    const chip = materials.createEngravedMesh(new THREE.BoxGeometry(cw, ch, 0.012), deskTopOpts, { outline: false });
    chip.position.set(cx, cy, 0.008);
    pcbGroup.add(chip);
  }

  // Stack of vintage 5.25" floppy diskettes on the desk near the left stack
  for (let f = 0; f < 5; f++) {
    const floppy = materials.createEngravedMesh(
      new THREE.BoxGeometry(0.133, 0.006, 0.133),
      f === 3 ? magentaPropOpts : steelOpts,
      { outlineThickness: 0.0022 },
    );
    floppy.position.set(-0.98 + (rng() - 0.5) * 0.015, 0.003 + f * 0.0065, -0.02 + (rng() - 0.5) * 0.015);
    floppy.rotation.y = 0.25 + (rng() - 0.5) * 0.35;
    desktopSurface.add(floppy);
  }

  // --- 11. TANGLED CABLES DISAPPEARING INTO DARKNESS + ONE SURREAL FLOATING UPWARD CABLE ---
  const cablePaths = [
    // Cascading cables draping off desk rear & sides into the void floor
    [
      [-0.68, 0.92, -0.48],
      [-0.86, 0.72, -0.58],
      [-0.92, 0.36, -0.52],
      [-1.02, 0.04, -0.34],
      [-1.45, 0.01, 0.22],
    ],
    [
      [-0.08, 1.04, -0.52],
      [-0.22, 0.74, -0.62],
      [-0.36, 0.32, -0.48],
      [-0.45, 0.02, -0.18],
      [-0.12, 0.01, 0.58],
    ],
    [
      [0.62, 0.90, -0.46],
      [0.82, 0.68, -0.56],
      [0.95, 0.28, -0.44],
      [0.78, 0.02, -0.14],
      [1.25, 0.01, 0.42],
    ],
    [
      [-1.26, 0.92, -0.38],
      [-1.42, 0.70, -0.54],
      [-1.56, 0.32, -0.40],
      [-1.42, 0.02, -0.12],
      [-1.88, 0.01, 0.38],
    ],
    [
      [0.18, 0.79, 0.19],
      [0.24, 0.79, -0.10],
      [0.42, 0.78, -0.42],
      [0.48, 0.52, -0.56],
      [0.32, 0.02, -0.42],
    ],
    [
      [-1.46, 0.80, -0.34],
      [-1.62, 0.72, -0.48],
      [-1.68, 0.30, -0.32],
      [-1.78, 0.01, 0.10],
    ],
    // Under-desk cascading umbilical loops
    [
      [-0.95, 0.64, -0.38],
      [-0.62, 0.46, -0.34],
      [-0.28, 0.58, -0.38],
      [0.12, 0.38, -0.34],
      [0.52, 0.62, -0.38],
    ],
    [
      [-0.84, 0.65, -0.36],
      [-0.44, 0.28, -0.28],
      [0.05, 0.14, -0.12],
      [0.64, 0.02, 0.18],
      [1.35, 0.01, 0.62],
    ],
    [
      [-1.12, 0.42, -0.30],
      [-0.88, 0.14, -0.38],
      [-0.42, 0.02, -0.52],
      [-0.18, 0.01, -0.98],
    ],
    [
      [0.84, 0.82, 0.26],
      [1.06, 0.78, 0.04],
      [1.34, 0.68, -0.24],
      [1.56, 0.24, -0.38],
      [1.82, 0.01, -0.12],
    ],
  ];

  cablePaths.forEach((pts, idx) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    const radius = idx % 3 === 0 ? 0.0105 : 0.0075;
    const matOpts = idx === 6 ? magentaPropOpts : idx % 2 === 0 ? cableOpts : steelOpts;
    deskRoot.add(
      materials.createEngravedMesh(new THREE.TubeGeometry(curve, 36, radius, 8, false), matOpts, {
        outlineThickness: 0.003,
      }),
    );
  });

  // SURREAL DETAIL #2: One power cable rising impossibly UPWARD into the dark void, gently undulating!
  const floatCablePts = [
    new THREE.Vector3(-1.54, 0.78, 0.04),
    new THREE.Vector3(-1.68, 1.15, -0.06),
    new THREE.Vector3(-1.58, 1.62, 0.08),
    new THREE.Vector3(-1.74, 2.15, -0.04),
    new THREE.Vector3(-1.62, 2.75, 0.06),
    new THREE.Vector3(-1.76, 3.45, -0.08),
  ];
  const floatCableGeom = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(floatCablePts), 44, 0.0095, 8, false);
  const floatCableBasePos = new Float32Array(floatCableGeom.attributes.position.array);
  const floatCable = materials.createEngravedMesh(floatCableGeom, cableOpts, {
    outlineThickness: 0.0035,
    outlineLitColor: PALETTE.phosphorGreen,
  });
  deskRoot.add(floatCable);

  // World-space scratch vectors for lamp light sync
  const _bulbWorld = new THREE.Vector3();
  const _lampDownWorld = new THREE.Vector3();
  let receiptScroll = 0;

  function update(dt, worldTime, { lampFlicker = 0, clockAccel = 0, noteLift = 0, receiptStep = 0, timeScale = 1 } = {}) {
    // Sync lamp light world position & aiming cone direction
    bulbMesh.getWorldPosition(_bulbWorld);
    sharedUniforms.uLampPos.value.copy(_bulbWorld);
    lampConeMesh.getWorldPosition(_lampDownWorld);
    sharedUniforms.uLampDir.value.subVectors(_lampDownWorld, _bulbWorld).normalize();

    const lampBrightness = Math.max(0.12, 1.05 - lampFlicker * 0.85);
    sharedUniforms.uLampIntensity.value = lampBrightness;
    bulbMat.color.copy(PALETTE.boneWhite).lerp(PALETTE.amber, lampFlicker * 0.65);

    // Desk fan blades slowly turning + smooth oscillating sweep
    fanBladesPivot.rotation.z -= dt * timeScale * 3.8;
    fanOscPivot.rotation.y = Math.sin(worldTime * 0.36) * 0.54;

    // Surreal orbiting paper sheet drifting gently above the desk
    const oa = worldTime * 0.24;
    orbitingPaper.position.set(
      -0.18 + Math.cos(oa) * 1.18,
      0.88 + Math.sin(oa * 1.5) * 0.16,
      -0.06 + Math.sin(oa) * 0.56,
    );
    orbitingPaper.rotation.set(
      0.22 + Math.sin(worldTime * 0.65) * 0.28,
      -oa + 0.6,
      Math.cos(worldTime * 0.52) * 0.24,
    );

    // Occasional draft lifting one desk note briefly before settling
    liftableNote.position.y = liftableNoteBaseY + noteLift * 0.24;
    liftableNote.rotation.x = -noteLift * 0.28;
    liftableNote.rotation.z = noteLift * 0.18;

    // Surreal upward-floating cable gentle zero-G undulation
    const posAttr = floatCableGeom.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const bx = floatCableBasePos[i * 3];
      const by = floatCableBasePos[i * 3 + 1];
      const bz = floatCableBasePos[i * 3 + 2];
      const h = Math.max(0, (by - 0.78) / 2.65);
      const swayX = Math.sin(worldTime * 0.75 + h * 4.2) * 0.085 * h * h;
      const swayZ = Math.cos(worldTime * 0.62 + h * 3.6) * 0.065 * h * h;
      posAttr.setXYZ(i, bx + swayX, by, bz + swayZ);
    }
    posAttr.needsUpdate = true;

    // Digital alarm clock ticking backwards (or accelerating briefly)
    updateClockFace(dt, timeScale, clockAccel, sharedUniforms.uColorDrain.value);

    // Receipt printer advancing slowly line-by-line (plus periodic mechanical feed spurts!)
    receiptScroll += dt * timeScale * (0.008 + receiptStep * 0.22);
    receiptMat.uniforms.uScroll.value = receiptScroll;
    printerLed.material.color.copy(
      receiptStep > 0.15 ? PALETTE.amber : Math.sin(worldTime * 3.0) > -0.4 ? PALETTE.phosphorGreen : PALETTE.carbonBlack,
    );
  }

  // Paint initial clock state immediately
  updateClockFace(0, 1, 0, 0);

  return {
    envRoot,
    deskRoot,
    desktopSurface,
    update,
  };
}
