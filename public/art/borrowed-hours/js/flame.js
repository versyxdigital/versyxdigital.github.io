import * as THREE from 'three';
import { PALETTE } from './palette.js';
import { createRng, createSculptedLoft, createSculptedRibbon } from './sculpt.js';

/**
 * Builds "The Burning Mind":
 * 1) A bold sculptural blossom of 24 folding, curling, scorching source-code sheets & ribbons
 *    erupting outward from the figure's fractured open cranium.
 * 2) A towering psychedelic Japanese woodblock flame built from a slender open-carved core spire,
 *    16 interlocking curling/folding/splitting 3D flame tongues (with black keyblock edges and
 *    vivid crimson -> hot magenta -> blazing amber -> bone-white strata), and 3 incandescent
 *    inner core wisps — preserving deep carbon-black negative space between licking curls.
 * 3) 140 genuine 3D tumbling incandescent paper/ember shards shedding upward into the darkness,
 *    gently displaced by pointer motion.
 */
export function createBurningMind(materials, sharedUniforms, headCrownAnchor, scene) {
  const rng = createRng(34709);

  const mindGroup = new THREE.Group();
  // Counter-rotate gently relative to figure root (1.12 rad) so the flame's main silhouette & rare face face the camera cleanly
  mindGroup.rotation.y = -0.82;
  headCrownAnchor.add(mindGroup);

  // ============================================================================
  // 1. BOLD SCULPTURAL CROWN OF FOLDING, BURNING SOURCE-CODE PAPER SHEETS
  // ============================================================================
  const paperGroup = new THREE.Group();
  mindGroup.add(paperGroup);

  // Tier 1: 14 large origami-folded manuscript sheets fanning dramatically outward from the fractured skull
  for (let i = 0; i < 14; i++) {
    const angle = (i / 14) * Math.PI * 2 + (rng() - 0.5) * 0.18;
    const height = 0.34 + rng() * 0.24;
    const width = 0.15 + rng() * 0.075;
    const spread = 0.18 + rng() * 0.14;
    const foldBack = 0.10 + rng() * 0.12;
    const dx = Math.cos(angle);
    const dz = Math.sin(angle);

    const sheetGeom = createSculptedRibbon({
      points: [
        [dx * 0.025, -0.085, dz * 0.025],
        [dx * (0.08 + spread * 0.48), height * 0.34, dz * (0.08 + spread * 0.48)],
        [dx * (0.11 + spread), height * 0.78, dz * (0.11 + spread)],
        [dx * (0.11 + spread + foldBack), height * (0.94 - rng() * 0.22), dz * (0.11 + spread + foldBack)],
      ],
      lengthSegments: 20,
      widthSegments: 8,
      // Taper cleanly to a narrow stem deep inside the fractured cranium crater so sheets erupt seamlessly!
      widthFn: (t) => width * (0.20 + 0.92 * Math.sin(Math.pow(t, 0.68) * Math.PI * 0.88)),
      curlFn: (t, s) => Math.sin(t * Math.PI) * (0.036 * (1 - s * s)) + (i % 2 === 0 ? 1 : -1) * 0.014 * s,
      twistFn: (t) => (i % 2 === 0 ? 1 : -1) * (0.28 + rng() * 0.32) * t,
    });

    const sheetMat = materials.createBurningPaperMaterial({
      seed: i * 1.93 + 0.6,
      burnLevel: 0.09 + rng() * 0.07,
    });
    paperGroup.add(new THREE.Mesh(sheetGeom, sheetMat));
  }

  // Tier 2: 10 tall spiralling, tearing ribbons of burning source code weaving directly up through the fire!
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2 + 0.22 + (rng() - 0.5) * 0.24;
    const h = 0.54 + rng() * 0.44;
    const swirl = (i % 2 === 0 ? 1 : -1) * (0.58 + rng() * 0.52);
    const rBase = 0.075 + rng() * 0.035;
    const rMid = 0.25 + rng() * 0.14;
    const rTop = 0.16 + rng() * 0.18;

    const pts = [];
    for (let k = 0; k <= 5; k++) {
      const kt = k / 5;
      const a = angle + swirl * kt;
      const rad =
        kt < 0.5
          ? THREE.MathUtils.lerp(rBase, rMid, Math.sin((kt / 0.5) * Math.PI * 0.5))
          : THREE.MathUtils.lerp(rMid, rTop, (kt - 0.5) / 0.5);
      pts.push([Math.cos(a) * rad, kt * h - 0.02, Math.sin(a) * rad]);
    }

    const ribbonGeom = createSculptedRibbon({
      points: pts,
      lengthSegments: 26,
      widthSegments: 8,
      widthFn: (t) => (0.11 + rng() * 0.045) * (0.28 + 0.85 * Math.sin(Math.pow(t, 0.6) * Math.PI * 0.92)) * (1.0 - t * 0.38),
      curlFn: (t, s) => 0.024 * Math.sin(t * Math.PI) * (s * s - 0.45),
      twistFn: (t) => swirl * t * 0.85,
    });

    const ribbonMat = materials.createBurningPaperMaterial({
      seed: 24.0 + i * 2.57,
      burnLevel: 0.12 + rng() * 0.08,
    });
    paperGroup.add(new THREE.Mesh(ribbonGeom, ribbonMat));
  }

  // ============================================================================
  // 2. TOWERING SCULPTURAL JAPANESE WOODBLOCK FLAME (SLIM CORE + 16 CURLING TONGUES)
  // ============================================================================
  const flameGroup = new THREE.Group();
  flameGroup.position.set(0, 0.04, 0);
  mindGroup.add(flameGroup);

  // Layer A: Slender Open-Carved Central Flame Spire (narrow silhouette, deeply carved negative-space cut-outs,
  // also hosts the crisp haunting woodblock ghost face during the rare event)
  const spireGeom = createSculptedLoft({
    points: [
      [0.0, 0.0, 0.0],
      [-0.02, 0.28, 0.02],
      [-0.07, 0.62, -0.02],
      [0.03, 1.02, 0.02],
      [0.08, 1.38, -0.02],
      [-0.03, 1.72, 0.0],
    ],
    lengthSegments: 64,
    radialSegments: 42,
    initialNormal: new THREE.Vector3(1, 0, 0),
    profileFn: (t, theta) => {
      // Sleek carved spire (NOT a fat balloon!) tapering into a sharp curling flame point
      const env = Math.pow(Math.sin(Math.pow(t, 0.56) * Math.PI), 0.95);
      const baseR = 0.035 + 0.155 * env * (1.0 - t * 0.36);
      const flutes =
        Math.sin(theta * 5.0 - t * 11.0) * 0.028 * env +
        Math.cos(theta * 8.0 + t * 15.0) * 0.012 * env;
      const r = Math.max(0.008, baseR + flutes);
      return { rN: r * 1.12, rB: r * 0.86 };
    },
    capStart: false,
    capEnd: true,
    capEndDepth: 0.03,
    uvRepeatU: 1.0,
    uvRepeatV: 1.0,
  });
  const spireMat = materials.createFlameMaterial({ seed: 1.4, layerType: 0.0 });
  flameGroup.add(new THREE.Mesh(spireGeom, spireMat));

  // Layer B: 16 Dramatic Interlocking Woodblock Flame Tongues & Splitting Tendrils!
  // Curving outward in sweeping Hokusai S-scrolls, folding back over themselves, and splitting into sharp tips
  const tongueSpecs = [
    // Monumental central crest soaring high and hooking dramatically to the left
    { angle: 0.15, h: 1.98, rStart: 0.08, rPeak: 0.24, rEnd: 0.06, twist: 1.45, width: 0.26, hook: 0.18, seed: 2.1 },
    // Tall counter-sweeping crest hooking right
    { angle: 3.15, h: 1.84, rStart: 0.09, rPeak: 0.28, rEnd: 0.12, twist: -1.55, width: 0.24, hook: 0.16, seed: 5.4 },
    // Iconic wide left-curling ukiyo-e hook tongue
    { angle: 2.75, h: 1.52, rStart: 0.10, rPeak: 0.46, rEnd: 0.28, twist: -1.25, width: 0.25, hook: 0.22, seed: 8.7 },
    // Iconic wide right-curling ukiyo-e hook tongue
    { angle: -0.45, h: 1.58, rStart: 0.10, rPeak: 0.44, rEnd: 0.24, twist: 1.35, width: 0.24, hook: 0.20, seed: 11.3 },
    // Front-left spiraling ribbon folding across the flame body
    { angle: 1.95, h: 1.28, rStart: 0.11, rPeak: 0.36, rEnd: 0.14, twist: -1.85, width: 0.22, hook: 0.14, seed: 14.9 },
    // Front-right spiraling ribbon crossing asymmetrically
    { angle: 0.92, h: 1.34, rStart: 0.11, rPeak: 0.34, rEnd: 0.12, twist: 1.75, width: 0.22, hook: 0.15, seed: 18.2 },
    // Mid-left splitting sharp magenta tendril
    { angle: 2.38, h: 1.12, rStart: 0.12, rPeak: 0.48, rEnd: 0.42, twist: -0.85, width: 0.18, hook: 0.16, seed: 21.6 },
    // Mid-right splitting sharp magenta tendril
    { angle: -0.92, h: 1.18, rStart: 0.12, rPeak: 0.46, rEnd: 0.38, twist: 0.95, width: 0.18, hook: 0.15, seed: 24.8 },
    // High delicate soaring crimson whip (left)
    { angle: 2.95, h: 1.78, rStart: 0.08, rPeak: 0.34, rEnd: 0.22, twist: -2.05, width: 0.16, hook: 0.14, seed: 28.4 },
    // High delicate soaring amber whip (right)
    { angle: -0.18, h: 1.72, rStart: 0.08, rPeak: 0.32, rEnd: 0.18, twist: 2.15, width: 0.16, hook: 0.14, seed: 31.7 },
    // Back-left deep curling mantle scroll (gives rich 3D volume during mouse parallax!)
    { angle: 3.85, h: 1.44, rStart: 0.10, rPeak: 0.38, rEnd: 0.18, twist: 1.40, width: 0.23, hook: 0.16, seed: 35.1 },
    // Back-right deep curling mantle scroll
    { angle: -1.85, h: 1.40, rStart: 0.10, rPeak: 0.38, rEnd: 0.20, twist: -1.45, width: 0.23, hook: 0.16, seed: 38.6 },
    // Lower fiery collar tongues licking outward right above the burning source-code sheets
    { angle: 1.45, h: 0.86, rStart: 0.12, rPeak: 0.38, rEnd: 0.34, twist: -1.15, width: 0.19, hook: 0.12, seed: 42.2 },
    { angle: -1.35, h: 0.92, rStart: 0.12, rPeak: 0.39, rEnd: 0.32, twist: 1.25, width: 0.19, hook: 0.12, seed: 45.9 },
    { angle: 4.55, h: 0.98, rStart: 0.11, rPeak: 0.36, rEnd: 0.28, twist: -1.30, width: 0.18, hook: 0.10, seed: 49.3 },
    { angle: 0.55, h: 0.82, rStart: 0.11, rPeak: 0.34, rEnd: 0.26, twist: 1.15, width: 0.17, hook: 0.10, seed: 53.0 },
  ];

  tongueSpecs.forEach((spec) => {
    const pts = [];
    const segs = 7;
    for (let k = 0; k <= segs; k++) {
      const kt = k / segs;
      const a = spec.angle + spec.twist * Math.pow(kt, 1.08);
      const rad =
        kt < 0.46
          ? THREE.MathUtils.lerp(spec.rStart, spec.rPeak, Math.sin((kt / 0.46) * Math.PI * 0.5))
          : THREE.MathUtils.lerp(spec.rPeak, spec.rEnd, Math.pow((kt - 0.46) / 0.54, 0.92));
      // Dramatic curling woodblock hook-over at the apex
      const hookDrop = kt > 0.78 ? -spec.hook * Math.pow((kt - 0.78) / 0.22, 2.0) : 0;
      const y = kt * spec.h + hookDrop;
      pts.push([Math.cos(a) * rad, y, Math.sin(a) * rad]);
    }

    const tGeom = createSculptedRibbon({
      points: pts,
      lengthSegments: 40,
      widthSegments: 10,
      widthFn: (t) => spec.width * Math.sin(Math.pow(t, 0.50) * Math.PI) * (1.0 - t * 0.25) + 0.012,
      curlFn: (t, s) => 0.038 * Math.sin(t * Math.PI) * (1.0 - s * s * 1.5),
      twistFn: (t) => spec.twist * 0.72 * t,
    });

    const tMat = materials.createFlameMaterial({
      seed: spec.seed,
      layerType: 1.0,
    });
    flameGroup.add(new THREE.Mesh(tGeom, tMat));
  });

  // Layer C: 3 Incandescent Bone-White / Blazing-Amber Inner Heart Tongues
  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * Math.PI * 2 + 0.4;
    const h = 0.85 + i * 0.16;
    const pts = [];
    for (let k = 0; k <= 5; k++) {
      const kt = k / 5;
      const a = ang + kt * 1.1;
      const r = 0.04 + Math.sin(kt * Math.PI) * 0.09;
      pts.push([Math.cos(a) * r, kt * h + 0.02, Math.sin(a) * r]);
    }
    const cGeom = createSculptedRibbon({
      points: pts,
      lengthSegments: 24,
      widthSegments: 8,
      widthFn: (t) => 0.16 * Math.sin(Math.pow(t, 0.55) * Math.PI),
      curlFn: (t, s) => 0.02 * Math.sin(t * Math.PI) * (1 - s * s),
    });
    flameGroup.add(new THREE.Mesh(cGeom, materials.createFlameMaterial({ seed: 70 + i * 4.1, layerType: 2.0 })));
  }

  // Rare Event: Haunting woodblock human presence dissolving organically inside the roaring fire
  // (carved purely from vertical rising woodblock flame strokes — never a floating solid mask!)
  const ghostFaceMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uFlameTime: sharedUniforms.uFlameTime,
      uFlameFace: sharedUniforms.uFlameFace,
      uFlameLean: sharedUniforms.uFlameLean,
      uColorDrain: sharedUniforms.uColorDrain,
    },
    vertexShader: `
      uniform float uFlameTime;
      uniform vec3 uFlameLean;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float r = length((uv - 0.5) * 2.0);
        p.z += (1.0 - clamp(r * r, 0.0, 1.0)) * 0.14;
        p.x += sin(uv.y * 5.0 - uFlameTime * 2.1) * 0.028 + uFlameLean.x * 0.55;
        p.z += cos(uv.y * 4.0 - uFlameTime * 1.8) * 0.02 + uFlameLean.z * 0.55;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      precision highp float;
      uniform float uFlameTime;
      uniform float uFlameFace;
      uniform float uColorDrain;
      varying vec2 vUv;

      const vec3 CARBON_BLACK = vec3(0.0627, 0.0627, 0.0706);
      const vec3 HOT_MAGENTA  = vec3(0.9412, 0.0, 0.5686);
      const vec3 AMBER        = vec3(0.9608, 0.6275, 0.0);
      const vec3 BONE_WHITE   = vec3(0.9098, 0.8941, 0.8627);

      float hash21(vec2 p) {
        p = fract(p * vec2(234.34, 435.345));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      float n2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        if (uFlameFace < 0.01) discard;
        vec2 q = (vUv - 0.5) * 2.0;

        // Rising organic flame heat distortion so the face truly breathes with the fire
        float fn = n2(vec2(q.x * 3.8, q.y * 3.2 - uFlameTime * 1.45));
        float fn2 = n2(vec2(q.x * 7.5 + 2.1, q.y * 6.0 - uFlameTime * 2.2));
        q.x += (fn - 0.5) * 0.065;
        q.y += (fn2 - 0.5) * 0.045;

        // Flame-licked sculptural visage silhouette (dissolves vertically into wisps at crown & jaw!)
        float chinTaper = mix(1.36, 0.86, smoothstep(-0.78, 0.32, q.y));
        float oval = length(vec2(q.x * 1.38 * chinTaper, (q.y - 0.02) * 1.06));
        float flameEdge = oval + (fn - 0.5) * 0.34 + (fn2 - 0.5) * 0.14;
        float faceMask = (1.0 - smoothstep(0.42, 0.78, flameEdge)) * smoothstep(-0.88, -0.45, q.y);
        if (faceMask < 0.03) discard;

        // Vertical flowing woodblock flame hatching lines across the ghostly visage
        float hatchWave = abs(fract(q.x * 14.0 + sin(q.y * 5.0 - uFlameTime * 1.6) * 0.55) - 0.5) * 2.0;
        float woodblockHatch = (1.0 - smoothstep(0.14, 0.24, hatchWave)) * 0.42;

        // Recessed melancholic almond eye sockets (subtle, hollowed, haunting)
        vec2 le = (q - vec2(-0.22, 0.14)) * vec2(1.05, 2.55);
        vec2 re = (q - vec2( 0.22, 0.14)) * vec2(1.05, 2.55);
        le.y += pow(le.x, 2.0) * 0.32; // Gentle weary downward outer slant
        re.y += pow(re.x, 2.0) * 0.32;
        float eyes = max(1.0 - smoothstep(0.08, 0.16, length(le)), 1.0 - smoothstep(0.08, 0.16, length(re)));

        // Delicate separated brows arching naturally above the eye sockets
        float lb = (1.0 - smoothstep(0.012, 0.030, abs(q.y - (0.275 - 0.55 * pow(q.x + 0.23, 2.0)))))
                 * smoothstep(-0.40, -0.34, q.x) * smoothstep(-0.07, -0.12, q.x);
        float rb = (1.0 - smoothstep(0.012, 0.030, abs(q.y - (0.275 - 0.55 * pow(q.x - 0.23, 2.0)))))
                 * smoothstep(0.07, 0.12, q.x) * smoothstep(0.40, 0.34, q.x);

        // Chiseled nose bridge shadow (asymmetric side shadow) + subtle nostril shadow
        float noseShadow = (1.0 - smoothstep(0.012, 0.042, abs(q.x + 0.032)))
                         * smoothstep(-0.15, 0.02, q.y) * (1.0 - smoothstep(0.14, 0.24, q.y)) * 0.72;
        float noseBase = (1.0 - smoothstep(0.035, 0.085, length((q - vec2(0.0, -0.145)) * vec2(1.0, 2.8)))) * 0.65;

        // Subtle gaunt cheekbone hollow shadows
        float cheekL = (1.0 - smoothstep(0.06, 0.24, length((q - vec2(-0.34, -0.06)) * vec2(1.3, 0.85)))) * 0.55;
        float cheekR = (1.0 - smoothstep(0.06, 0.24, length((q - vec2( 0.34, -0.06)) * vec2(1.3, 0.85)))) * 0.55;

        // Delicate parted tired lips (upper lip bow + shadow gap)
        float upperLip = (1.0 - smoothstep(0.014, 0.034, abs(q.y - (-0.31 + 0.02 * cos(q.x * 22.0)))))
                       * smoothstep(-0.16, -0.10, q.x) * smoothstep(0.16, 0.10, q.x);
        float mouthGap = 1.0 - smoothstep(0.042, 0.095, length((q - vec2(0.0, -0.345)) * vec2(0.82, 3.2)));

        // Glowing amber/bone flame relief highlighted strictly on brow ridge, nose bridge & cheekbones
        float relief = smoothstep(0.70, 0.12, oval) * (0.55 + 0.45 * fn);
        vec3 col = mix(HOT_MAGENTA, AMBER, smoothstep(0.68, 0.26, flameEdge));
        col = mix(col, BONE_WHITE, smoothstep(0.38, 0.05, oval) * 0.62 * relief);

        // Carve haunting features & flowing woodblock keyblock strokes in Carbon Black
        float darkInk = clamp(
          eyes * 1.05 + max(upperLip * 0.72, mouthGap * 0.92) +
          max(lb, rb) * 0.78 + noseShadow + noseBase + (cheekL + cheekR) + woodblockHatch,
          0.0, 1.0
        );
        col = mix(col, CARBON_BLACK, darkInk);

        // Faint ember glint deep inside the weary hollowed eyes
        float glint = max(
          1.0 - smoothstep(0.008, 0.022, length(q - vec2(-0.20, 0.15))),
          1.0 - smoothstep(0.008, 0.022, length(q - vec2( 0.24, 0.15)))
        );
        col = mix(col, AMBER, glint * 0.65);

        if (uColorDrain > 0.001) {
          float g = dot(col, vec3(0.299, 0.587, 0.114));
          col = mix(col, mix(CARBON_BLACK, BONE_WHITE, smoothstep(0.06, 0.8, g)), uColorDrain);
        }

        // Seamless wispy flame alpha so it materialises FROM the fire rather than floating over it
        float alpha = faceMask * uFlameFace * clamp(0.42 + darkInk * 0.52, 0.0, 0.88);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const ghostFaceMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.82, 16, 20), ghostFaceMat);
  ghostFaceMesh.position.set(0.02, 0.96, 0.26);
  ghostFaceMesh.renderOrder = 4;
  flameGroup.add(ghostFaceMesh);

  // Invisible hit-proxy sphere around the flame for clean cursor hover interaction
  const flameHitTarget = new THREE.Mesh(
    new THREE.SphereGeometry(0.72, 10, 8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  flameHitTarget.position.set(0, 0.92, 0);
  flameHitTarget.name = 'flame-hit-target';
  flameGroup.add(flameHitTarget);

  // ============================================================================
  // 3. SHEDDING INCANDESCENT FRAGMENTS & FLOATING BURNT CODE EMBERS (140 3D SHARDS)
  // ============================================================================
  const EMBER_COUNT = 140;
  const shardGeom = new THREE.BufferGeometry();
  shardGeom.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [
        0.0, 0.022, 0.002,
        -0.013, 0.002, -0.003,
        0.012, -0.001, 0.004,
        0.002, -0.020, -0.002,
      ],
      3,
    ),
  );
  shardGeom.setIndex([0, 1, 2, 1, 3, 2]);
  shardGeom.computeVertexNormals();

  const shardMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    side: THREE.DoubleSide,
  });

  const embers = new THREE.InstancedMesh(shardGeom, shardMat, EMBER_COUNT);
  embers.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  embers.frustumCulled = false;
  scene.add(embers);

  const emberData = [];
  const baseColor = new THREE.Color();
  const monoColor = new THREE.Color();
  for (let i = 0; i < EMBER_COUNT; i++) {
    const isDust = i >= 92;
    emberData.push({
      isDust,
      phase: rng(),
      speed: isDust ? 0.028 + rng() * 0.032 : 0.095 + rng() * 0.14,
      angle: rng() * Math.PI * 2,
      swirlSpeed: (rng() - 0.5) * (isDust ? 0.35 : 1.45),
      radiusBase: isDust ? 0.4 + rng() * 2.8 : 0.06 + rng() * 0.34,
      radiusSpread: isDust ? 0.18 : 0.46 + rng() * 0.58,
      heightSpan: isDust ? 2.6 + rng() * 1.4 : 1.85 + rng() * 2.0,
      baseY: isDust ? 0.25 + rng() * 0.7 : 0.0,
      scale: isDust ? 0.38 + rng() * 0.55 : 0.55 + rng() * 1.15,
      rotSpeed: new THREE.Vector3((rng() - 0.5) * 4.5, (rng() - 0.5) * 4.5, (rng() - 0.5) * 4.5),
      pushVel: new THREE.Vector3(),
      pushOff: new THREE.Vector3(),
      colorPick: rng(),
    });
  }

  const _crownWorld = new THREE.Vector3();
  const _pos = new THREE.Vector3();
  const _quat = new THREE.Quaternion();
  const _euler = new THREE.Euler();
  const _scale = new THREE.Vector3();
  const _mat4 = new THREE.Matrix4();
  const _toPointer = new THREE.Vector3();

  function update(dt, flameTime, worldTime, pointerWorld, pointerSpeed) {
    headCrownAnchor.getWorldPosition(_crownWorld);
    sharedUniforms.uFlamePos.value.set(
      _crownWorld.x + sharedUniforms.uFlameLean.value.x * 0.45,
      _crownWorld.y + 0.82,
      _crownWorld.z + sharedUniforms.uFlameLean.value.z * 0.45,
    );

    const flicker =
      1.0 +
      Math.sin(flameTime * 3.7) * 0.075 +
      Math.sin(flameTime * 7.9 + 1.4) * 0.045 +
      Math.sin(flameTime * 13.1 + 0.6) * 0.02;
    const surge = sharedUniforms.uFlameSurge.value;
    sharedUniforms.uFlameIntensity.value = (1.38 + surge * 0.62) * flicker;

    const warmth = 0.55 + 0.35 * Math.sin(flameTime * 1.65) + surge * 0.2;
    sharedUniforms.uFlameColor.value.copy(PALETTE.amber).lerp(PALETTE.boneWhite, Math.max(0, surge * 0.28));
    sharedUniforms.uFlameSecondary.value.copy(PALETTE.hotMagenta).lerp(PALETTE.amber, warmth * 0.22);

    const drain = sharedUniforms.uColorDrain.value;

    for (let i = 0; i < EMBER_COUNT; i++) {
      const e = emberData[i];
      const tClock = e.isDust ? worldTime : flameTime;
      const life = (e.phase + tClock * e.speed) % 1.0;

      if (e.isDust) {
        const a = e.angle + worldTime * e.swirlSpeed;
        _pos.set(
          Math.cos(a) * e.radiusBase - 0.18,
          e.baseY + life * e.heightSpan,
          Math.sin(a) * e.radiusBase * 0.65 - 0.25,
        );
      } else {
        const a = e.angle + flameTime * e.swirlSpeed + life * 2.8;
        const rad = e.radiusBase + Math.pow(life, 0.85) * e.radiusSpread;
        _pos.set(
          _crownWorld.x + Math.cos(a) * rad + sharedUniforms.uFlameLean.value.x * life * 0.85,
          _crownWorld.y + 0.28 + life * e.heightSpan,
          _crownWorld.z + Math.sin(a) * rad + sharedUniforms.uFlameLean.value.z * life * 0.85,
        );
      }

      if (pointerWorld && pointerSpeed > 0.002) {
        _toPointer.subVectors(_pos, pointerWorld);
        const dSq = _toPointer.lengthSq();
        if (dSq < 1.15 && dSq > 0.0001) {
          const force = (1.0 - Math.sqrt(dSq) / 1.07) * Math.min(pointerSpeed * 2.4, 0.55) * dt * 16.0;
          _toPointer.normalize();
          e.pushVel.addScaledVector(_toPointer, force);
          e.pushVel.y += force * 0.35;
        }
      }

      const damp = Math.exp(-dt * 2.8);
      e.pushVel.multiplyScalar(damp);
      e.pushOff.addScaledVector(e.pushVel, dt * 3.5);
      e.pushOff.multiplyScalar(Math.exp(-dt * 1.4));
      _pos.add(e.pushOff);

      const env = Math.sin(life * Math.PI);
      const s = e.scale * Math.pow(env, 0.65) * (e.isDust ? 0.58 : 1.0);
      _euler.set(e.rotSpeed.x * tClock + i, e.rotSpeed.y * tClock + i * 0.7, e.rotSpeed.z * tClock);
      _quat.setFromEuler(_euler);
      _scale.set(s, s * (e.isDust ? 0.6 : 1.35), s);
      _mat4.compose(_pos, _quat, _scale);
      embers.setMatrixAt(i, _mat4);

      if (e.isDust) {
        baseColor.copy(e.colorPick > 0.55 ? PALETTE.phosphorGreen : PALETTE.boneWhite);
        baseColor.lerp(PALETTE.carbonBlack, 0.55 + (1.0 - env) * 0.4);
      } else {
        if (life < 0.22) {
          baseColor.copy(PALETTE.boneWhite).lerp(PALETTE.amber, life / 0.22);
        } else if (life < 0.62) {
          baseColor.copy(PALETTE.amber).lerp(PALETTE.hotMagenta, (life - 0.22) / 0.40);
        } else {
          baseColor.copy(PALETTE.hotMagenta).lerp(PALETTE.carbonBlack, (life - 0.62) / 0.38);
        }
      }

      if (drain > 0.001) {
        const lum = baseColor.r * 0.299 + baseColor.g * 0.587 + baseColor.b * 0.114;
        monoColor.copy(PALETTE.carbonBlack).lerp(PALETTE.boneWhite, THREE.MathUtils.clamp(lum * 1.4, 0, 1));
        baseColor.lerp(monoColor, drain);
      }

      embers.setColorAt(i, baseColor);
    }

    embers.instanceMatrix.needsUpdate = true;
    if (embers.instanceColor) embers.instanceColor.needsUpdate = true;
  }

  return {
    mindGroup,
    flameGroup,
    flameHitTarget,
    update,
  };
}
