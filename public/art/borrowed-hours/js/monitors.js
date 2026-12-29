import * as THREE from 'three';
import { PALETTE, PALETTE_HEX } from './palette.js';
import { createBeveledBox, createCurvedCRTScreen, createRng } from './sculpt.js';

/**
 * Builds 4 individually modelled vintage CRT monitors, each running its own
 * live procedural canvas artwork through a custom curved-glass CRT phosphor shader:
 *  - Monitor 1: Infinitely rotating, slightly warped black-and-white hypnotic spiral
 *  - Monitor 2: Endless compiler terminal that never finishes (with uncomfortable cursor pauses)
 *  - Monitor 3: Slowly rotating 3D wireframe human brain periodically dropping geometry chunks
 *  - Monitor 4: Hot magenta TV static interrupted by a single taut amber oscilloscope signal
 *
 * Also supports hover-triggered signal glitches, occasional brief dropouts, and the
 * synchronized rare event where all 4 monitors simultaneously display "GO TO SLEEP".
 */
export function createMonitors(materials, sharedUniforms, deskGroup) {
  const rng = createRng(90347);

  // Fine copperplate CRT housing engraving presets (deep carbon shadows + fine lines, zero zebra stripes!)
  const housingMatOpts = {
    baseInk: PALETTE.electricBlue,
    shadowInk: PALETTE.deepViolet,
    highlightInk: PALETTE.amber,
    rimInk: PALETTE.phosphorGreen,
    hatchScale: 84.0,
    hatchAngle: 0.28,
    hatchMode: 1.0,
    inkDensity: 0.86,
    crossWeight: 0.72,
    rimStrength: 0.88,
    curvatureBoost: 1.0,
    lightResponsiveness: 0.90,
  };

  const darkBezelOpts = {
    baseInk: PALETTE.deepViolet,
    shadowInk: PALETTE.deepViolet,
    highlightInk: PALETTE.phosphorGreen,
    rimInk: PALETTE.phosphorGreen,
    hatchScale: 98.0,
    hatchAngle: 0.12,
    hatchMode: 1.0,
    inkDensity: 0.68,
    crossWeight: 0.62,
    rimStrength: 0.92,
    curvatureBoost: 1.08,
    lightResponsiveness: 0.78,
  };

  // Helper: render the rare synchronized takeover message onto any monitor canvas
  function drawGoToSleep(ctx, w, h, time, flickerSeed) {
    ctx.fillStyle = PALETTE_HEX.carbonBlack;
    ctx.fillRect(0, 0, w, h);

    // Subtle warning scan bands
    ctx.fillStyle = 'rgba(240, 0, 145, 0.12)';
    for (let y = 0; y < h; y += 16) {
      if ((Math.floor(y / 16 + time * 4) % 3) === 0) {
        ctx.fillRect(0, y, w, 4);
      }
    }

    // Crisp engraved border frame
    ctx.strokeStyle = PALETTE_HEX.hotMagenta;
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 18, w - 36, h - 36);

    const pulse = Math.sin(time * 6.0 + flickerSeed) > -0.75 ? 1 : 0.25;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = PALETTE_HEX.boneWhite;
    ctx.font = `700 ${Math.floor(w * 0.125)}px "IBM Plex Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GO TO', w * 0.5, h * 0.42);
    ctx.fillStyle = PALETTE_HEX.hotMagenta;
    ctx.fillText('SLEEP', w * 0.5, h * 0.58);
    ctx.globalAlpha = 1;

    ctx.fillStyle = PALETTE_HEX.phosphorGreen;
    ctx.font = `400 ${Math.floor(w * 0.045)}px "IBM Plex Mono", monospace`;
    ctx.fillText('03:47:00 // INTERRUPT', w * 0.5, h * 0.80);
  }

  // Helper: build a deeply detailed 3D vintage CRT chassis with recessed screen,
  // tapered rear cathode housing, ventilation louver slots, knobs, power LED & stand
  function buildCRTUnit({
    width,
    height,
    depth,
    screenW,
    screenH,
    tint,
    hasPedestal = true,
    hasRackHandles = false,
    canvasW = 384,
    canvasH = 320,
    scanlineCount = 135,
  }) {
    const unit = new THREE.Group();

    const canvas = document.createElement('canvas');
    canvas.width = canvasW;
    canvas.height = canvasH;
    const ctx = canvas.getContext('2d');
    const texture = new THREE.CanvasTexture(canvas);
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.colorSpace = THREE.SRGBColorSpace;

    const crtMat = materials.createCRTMaterial({ map: texture, tint, scanlineCount });

    const bodyY = hasPedestal ? height * 0.5 + 0.085 : height * 0.5;
    const bodyGroup = new THREE.Group();
    bodyGroup.position.set(0, bodyY, 0);
    unit.add(bodyGroup);

    // Front chunky chamfered CRT bezel shell
    const frontShell = materials.createEngravedMesh(
      createBeveledBox(width, height, depth * 0.48, 0.028, 3),
      housingMatOpts,
      {
        outlineThickness: 0.0068,
        outlineLitColor: tint,
        creases: true,
        creaseColor: PALETTE.phosphorGreen,
        creaseOpacity: 0.48,
      },
    );
    frontShell.position.set(0, 0, depth * 0.14);
    bodyGroup.add(frontShell);

    // Recessed inner dark bezel collar around glass
    const innerFrame = materials.createEngravedMesh(
      createBeveledBox(screenW + 0.042, screenH + 0.042, 0.036, 0.014, 2),
      darkBezelOpts,
      { outlineThickness: 0.004, creases: true, creaseOpacity: 0.4 },
    );
    innerFrame.position.set(0, 0.012, depth * 0.37);
    bodyGroup.add(innerFrame);

    // Tapered vintage cathode rear housing
    const rearMid = materials.createEngravedMesh(
      createBeveledBox(width * 0.80, height * 0.78, depth * 0.42, 0.024, 2),
      housingMatOpts,
      { outlineThickness: 0.006, creases: true, creaseOpacity: 0.36 },
    );
    rearMid.position.set(0, 0.005, -depth * 0.24);
    bodyGroup.add(rearMid);

    const cathodeNeck = materials.createEngravedMesh(
      createBeveledBox(width * 0.46, height * 0.44, depth * 0.26, 0.018, 2),
      housingMatOpts,
      { outlineThickness: 0.005, creases: true, creaseOpacity: 0.34 },
    );
    cathodeNeck.position.set(0, 0.01, -depth * 0.50);
    bodyGroup.add(cathodeNeck);

    // Top & side ventilation louver slots (obsessive engraved detail!)
    const ventGeom = new THREE.BoxGeometry(width * 0.62, 0.006, 0.014);
    for (let v = 0; v < 6; v++) {
      const vent = materials.createEngravedMesh(ventGeom, darkBezelOpts, { outline: false });
      vent.position.set(0, height * 0.5 + 0.002, depth * 0.04 - v * 0.034);
      bodyGroup.add(vent);
    }

    // Bottom bezel controls: rotary brightness/contrast knobs, vents & glowing power LED
    const knobGeom = new THREE.CylinderGeometry(0.011, 0.012, 0.018, 10);
    knobGeom.rotateX(Math.PI / 2);
    for (let k = 0; k < 3; k++) {
      const knob = materials.createEngravedMesh(knobGeom, darkBezelOpts, { outlineThickness: 0.0025 });
      knob.position.set(width * 0.22 + k * 0.034, -height * 0.42, depth * 0.385);
      bodyGroup.add(knob);
    }

    // Power rocker button & LED
    const pwrBtn = materials.createEngravedMesh(new THREE.BoxGeometry(0.026, 0.018, 0.016), darkBezelOpts, {
      outlineThickness: 0.0025,
    });
    pwrBtn.position.set(-width * 0.36, -height * 0.42, depth * 0.385);
    bodyGroup.add(pwrBtn);

    const ledMat = new THREE.MeshBasicMaterial({ color: tint });
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.008, 0.008), ledMat);
    led.position.set(-width * 0.28, -height * 0.42, depth * 0.39);
    bodyGroup.add(led);

    // Subtle vintage metallic badge plate
    const badge = materials.createEngravedMesh(
      new THREE.BoxGeometry(0.072, 0.012, 0.006),
      { ...darkBezelOpts, baseInk: PALETTE.boneWhite, inkDensity: 1.15 },
      { outline: false },
    );
    badge.position.set(-width * 0.04, -height * 0.42, depth * 0.388);
    bodyGroup.add(badge);

    // Optional Sony PVM broadcast side rack handles
    if (hasRackHandles) {
      for (const sx of [-1, 1]) {
        const handleBar = materials.createEngravedMesh(
          createBeveledBox(0.018, height * 0.62, 0.048, 0.005, 2),
          darkBezelOpts,
          { outlineThickness: 0.0035, creases: true, creaseOpacity: 0.48 },
        );
        handleBar.position.set(sx * (width * 0.5 + 0.012), 0, depth * 0.34);
        bodyGroup.add(handleBar);
      }
    }

    // Swivel tilt pedestal base
    if (hasPedestal) {
      const neck = materials.createEngravedMesh(new THREE.CylinderGeometry(0.085, 0.11, 0.062, 16), darkBezelOpts, {
        outlineThickness: 0.0045,
      });
      neck.position.set(0, 0.055, 0.02);
      unit.add(neck);

      const foot = materials.createEngravedMesh(createBeveledBox(width * 0.72, 0.032, depth * 0.62, 0.012, 2), housingMatOpts, {
        outlineThickness: 0.005,
        creases: true,
        creaseOpacity: 0.4,
      });
      foot.position.set(0, 0.016, 0.02);
      unit.add(foot);
    }

    // Genuine curved spherical-bulge CRT glass screen mesh
    const screenGeom = createCurvedCRTScreen(screenW, screenH, 0.028, 22, 18);
    const screenMesh = new THREE.Mesh(screenGeom, crtMat);
    screenMesh.position.set(0, 0.012, depth * 0.384);
    screenMesh.userData.isCRTScreen = true;
    bodyGroup.add(screenMesh);

    return {
      unit,
      bodyGroup,
      screenMesh,
      crtMat,
      canvas,
      ctx,
      texture,
      ledMat,
      hoverGlitch: 0,
      signalLoss: 0,
    };
  }

  // ============================================================================
  // MONITOR 1: INFINITELY ROTATING HYPNOTIC SPIRAL (Left-Center Workstation CRT)
  // ============================================================================
  const mon1 = buildCRTUnit({
    width: 0.56,
    height: 0.48,
    depth: 0.44,
    screenW: 0.43,
    screenH: 0.33,
    tint: PALETTE.boneWhite,
    hasPedestal: true,
    canvasW: 360,
    canvasH: 280,
    scanlineCount: 140,
  });
  mon1.unit.position.set(-0.84, 0.0, -0.26);
  mon1.unit.rotation.y = 0.28;
  deskGroup.add(mon1.unit);

  function renderSpiral(t, goToSleep) {
    const { ctx, canvas } = mon1;
    const w = canvas.width;
    const h = canvas.height;
    if (goToSleep) {
      drawGoToSleep(ctx, w, h, t, 1.1);
      mon1.texture.needsUpdate = true;
      return;
    }

    ctx.fillStyle = PALETTE_HEX.carbonBlack;
    ctx.fillRect(0, 0, w, h);

    const cx = w * 0.5 + Math.sin(t * 0.55) * 6;
    const cy = h * 0.5 + Math.cos(t * 0.42) * 5;
    const maxR = Math.hypot(w, h) * 0.58;

    // 10 crisp alternating bone-white & carbon-black warped hypnotic logarithmic spiral arms
    const arms = 10;
    const spin = -t * 1.15;
    for (let a = 0; a < arms; a += 2) {
      const baseAngle = (a / arms) * Math.PI * 2 + spin;
      const nextAngle = ((a + 1) / arms) * Math.PI * 2 + spin;

      ctx.beginPath();
      const steps = 44;
      for (let i = 0; i <= steps; i++) {
        const f = i / steps;
        const r = Math.pow(f, 1.38) * maxR;
        const warp = Math.sin(f * 8.0 - t * 1.8) * 0.14;
        const theta = baseAngle + f * 6.8 + warp;
        const x = cx + Math.cos(theta) * r;
        const y = cy + Math.sin(theta) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      for (let i = steps; i >= 0; i--) {
        const f = i / steps;
        const r = Math.pow(f, 1.38) * maxR;
        const warp = Math.sin(f * 8.0 - t * 1.8) * 0.14;
        const theta = nextAngle + f * 6.8 + warp;
        const x = cx + Math.cos(theta) * r;
        const y = cy + Math.sin(theta) * r;
        ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = PALETTE_HEX.boneWhite;
      ctx.fill();
    }

    // Center hypnotic vortex ring with subtle phosphor-green accent crosshair
    ctx.strokeStyle = PALETTE_HEX.phosphorGreen;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 18 + Math.sin(t * 2.2) * 3, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = PALETTE_HEX.carbonBlack;
    ctx.beginPath();
    ctx.arc(cx, cy, 9, 0, Math.PI * 2);
    ctx.fill();

    mon1.texture.needsUpdate = true;
  }

  // ============================================================================
  // MONITOR 2: ENDLESS COMPILER TERMINAL (Center-Left, Stacked on Obsolete Pizza-Box PC)
  // ============================================================================
  // Obsolete horizontal desktop chassis pedestal underneath Monitor 2
  // Positioned cleanly to the right of the flame occlusion ray so all 4 CRT screens shine unobstructed!
  const pizzaBox = new THREE.Group();
  pizzaBox.position.set(0.24, 0.0, -0.32);
  pizzaBox.rotation.y = -0.06;
  deskGroup.add(pizzaBox);

  const pbBody = materials.createEngravedMesh(createBeveledBox(0.54, 0.15, 0.44, 0.016, 2), housingMatOpts, {
    outlineThickness: 0.006,
    creases: true,
    creaseOpacity: 0.5,
  });
  pbBody.position.set(0, 0.075, 0);
  pizzaBox.add(pbBody);

  // 5.25" & 3.5" drive bay slots + eject buttons + green/amber disk activity LEDs
  for (const [bx, bw] of [
    [-0.12, 0.16],
    [0.10, 0.14],
  ]) {
    const bay = materials.createEngravedMesh(new THREE.BoxGeometry(bw, 0.044, 0.018), darkBezelOpts, {
      outlineThickness: 0.003,
    });
    bay.position.set(bx, 0.085, 0.22);
    pizzaBox.add(bay);

    const slot = new THREE.Mesh(
      new THREE.BoxGeometry(bw * 0.78, 0.007, 0.008),
      new THREE.MeshBasicMaterial({ color: PALETTE.carbonBlack }),
    );
    slot.position.set(bx, 0.088, 0.228);
    pizzaBox.add(slot);
  }
  const pbLed1 = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.008, 0.008), new THREE.MeshBasicMaterial({ color: PALETTE.phosphorGreen }));
  pbLed1.position.set(-0.22, 0.042, 0.222);
  pizzaBox.add(pbLed1);
  const pbLed2 = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.008, 0.008), new THREE.MeshBasicMaterial({ color: PALETTE.amber }));
  pbLed2.position.set(-0.195, 0.042, 0.222);
  pizzaBox.add(pbLed2);

  const mon2 = buildCRTUnit({
    width: 0.54,
    height: 0.52,
    depth: 0.42,
    screenW: 0.42,
    screenH: 0.37,
    tint: PALETTE.phosphorGreen,
    hasPedestal: true,
    canvasW: 384,
    canvasH: 340,
    scanlineCount: 155,
  });
  mon2.unit.position.set(0.24, 0.15, -0.32);
  mon2.unit.rotation.y = -0.06;
  deskGroup.add(mon2.unit);

  const compileLogTemplates = [
    ['[CC] ', 'src/consciousness/awake.c', PALETTE_HEX.phosphorGreen],
    ['[LD] ', 'linking borrowed_hours.o ...', PALETTE_HEX.phosphorGreen],
    ['WARN ', 'sleep_debt overflow (0x0347)', PALETTE_HEX.amber],
    ['[CC] ', 'src/memory/quiet_dread.rs', PALETTE_HEX.phosphorGreen],
    ['[OPT]', 'inlining forgetToLive() -> inf', PALETTE_HEX.phosphorGreen],
    ['WARN ', 'human_reserve <= 0.02%', PALETTE_HEX.hotMagenta],
    ['[CC] ', 'src/time/amortize_youth.glsl', PALETTE_HEX.phosphorGreen],
    ['[AR] ', 'archiving libexhaustion.a', PALETTE_HEX.phosphorGreen],
    ['NOTE ', 'retrying allocation (attempt 9941)', PALETTE_HEX.boneWhite],
    ['[CC] ', 'src/ego/just_one_more.ts', PALETTE_HEX.phosphorGreen],
    ['WARN ', 'unresolved symbol: tomorrow', PALETTE_HEX.amber],
    ['[LD] ', 'relocating .text.burnout', PALETTE_HEX.phosphorGreen],
    ['ERR? ', 'clock drift detected (-00:01)', PALETTE_HEX.hotMagenta],
    ['[CC] ', 'src/heart/caffeine_loop.s', PALETTE_HEX.phosphorGreen],
    ['[LD] ', 'finalizing target [99.4%]', PALETTE_HEX.amber],
    ['WAIT ', 'dependency changed -> rebuilding', PALETTE_HEX.hotMagenta],
  ];

  const termLines = [];
  for (let i = 0; i < 16; i++) {
    termLines.push(compileLogTemplates[i % compileLogTemplates.length]);
  }
  let termLineCounter = 16;
  let nextLineTime = 0;
  let cursorPauseUntil = 0;

  function renderTerminal(t, goToSleep) {
    const { ctx, canvas } = mon2;
    const w = canvas.width;
    const h = canvas.height;
    if (goToSleep) {
      drawGoToSleep(ctx, w, h, t, 2.3);
      mon2.texture.needsUpdate = true;
      return;
    }

    // Occasionally trigger an uncomfortable terminal hang before resuming output
    if (t > nextLineTime && t > cursorPauseUntil) {
      if (rng() < 0.07) {
        cursorPauseUntil = t + 3.2 + rng() * 2.8;
      } else {
        termLines.push(compileLogTemplates[termLineCounter % compileLogTemplates.length]);
        termLineCounter++;
        if (termLines.length > 15) termLines.shift();
        nextLineTime = t + 0.24 + rng() * 0.42;
      }
    }

    ctx.fillStyle = PALETTE_HEX.carbonBlack;
    ctx.fillRect(0, 0, w, h);

    // Header bar
    ctx.fillStyle = PALETTE_HEX.phosphorGreen;
    ctx.fillRect(10, 10, w - 20, 22);
    ctx.fillStyle = PALETTE_HEX.carbonBlack;
    ctx.font = '700 13px "IBM Plex Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('MAKE // BORROWED_HOURS v03.47 [BUILD]', 16, 21);

    // Scrolling compile lines
    ctx.font = '500 12.5px "IBM Plex Mono", monospace';
    const lineH = 17.5;
    for (let i = 0; i < termLines.length; i++) {
      const [tag, msg, col] = termLines[i];
      const y = 48 + i * lineH;
      ctx.fillStyle = col;
      ctx.fillText(tag, 14, y);
      ctx.fillStyle = col === PALETTE_HEX.phosphorGreen ? PALETTE_HEX.boneWhite : col;
      ctx.fillText(msg, 58, y);
    }

    // Never-finishing progress bar (climbs slowly to 99%, snaps back to 64%)
    const prog = 0.64 + ((t * 0.045) % 0.355);
    const barY = h - 38;
    ctx.strokeStyle = PALETTE_HEX.phosphorGreen;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(14, barY, w - 28, 14);
    ctx.fillStyle = prog > 0.96 ? PALETTE_HEX.hotMagenta : PALETTE_HEX.phosphorGreen;
    ctx.fillRect(17, barY + 3, (w - 34) * prog, 8);

    // Prompt + blinking cursor (stays solid/uncomfortably still when paused)
    const promptY = h - 14;
    ctx.fillStyle = PALETTE_HEX.phosphorGreen;
    ctx.fillText(`> ${t < cursorPauseUntil ? 'waiting on self...' : 'compiling...'} ${(prog * 100).toFixed(1)}%`, 14, promptY);
    if (Math.floor(t * 2.4) % 2 === 0 || t < cursorPauseUntil) {
      ctx.fillRect(w - 26, promptY - 6, 9, 12);
    }

    // Blink pizza-box drive activity LEDs
    pbLed2.material.color.copy(Math.sin(t * 14.0) > 0.2 ? PALETTE.amber : PALETTE.carbonBlack);

    mon2.texture.needsUpdate = true;
  }

  // ============================================================================
  // MONITOR 3: ROTATING WIREFRAME HUMAN BRAIN LOSING GEOMETRY (Right-Center CRT)
  // ============================================================================
  const mon3 = buildCRTUnit({
    width: 0.50,
    height: 0.44,
    depth: 0.40,
    screenW: 0.39,
    screenH: 0.31,
    tint: PALETTE.phosphorGreen,
    hasPedestal: true,
    canvasW: 360,
    canvasH: 290,
    scanlineCount: 130,
  });
  mon3.unit.position.set(0.86, 0.0, -0.20);
  mon3.unit.rotation.y = -0.28;
  deskGroup.add(mon3.unit);

  // Build genuine procedural 3D bilateral cerebral cortex wireframe vertices & edges
  const brainVerts = [];
  const brainEdges = [];
  const stacks = 12;
  const slices = 18;
  for (let hemi = -1; hemi <= 1; hemi += 2) {
    const baseIdx = brainVerts.length;
    for (let i = 0; i <= stacks; i++) {
      const phi = (i / stacks) * Math.PI;
      for (let j = 0; j <= slices; j++) {
        const theta = (j / slices) * Math.PI; // Half-shell per hemisphere
        let sx = Math.sin(phi) * Math.sin(theta) * hemi;
        let sy = Math.cos(phi);
        let sz = Math.sin(phi) * Math.cos(theta);

        // Organic cortical lobes (frontal bulge, temporal dip, occipital taper) + gyri ridges
        const gyri = 1.0 + 0.08 * Math.sin(sx * 11 + sz * 9) * Math.cos(sy * 12);
        const x = (sx * 0.56 + hemi * 0.09) * gyri;
        const y = (sy * 0.68 + 0.08 * Math.sin(sz * 2.5)) * gyri;
        const z = sz * 0.92 * gyri;
        brainVerts.push({ x, y, z, sector: Math.floor(((sz + 1.0) * 3.5 + (hemi > 0 ? 0 : 4))) });
      }
    }
    const stride = slices + 1;
    for (let i = 0; i < stacks; i++) {
      for (let j = 0; j < slices; j++) {
        const a = baseIdx + i * stride + j;
        const b = baseIdx + (i + 1) * stride + j;
        const c = baseIdx + i * stride + (j + 1);
        brainEdges.push([a, b, brainVerts[a].sector]);
        brainEdges.push([a, c, brainVerts[a].sector]);
      }
    }
  }

  function renderBrain(t, goToSleep) {
    const { ctx, canvas } = mon3;
    const w = canvas.width;
    const h = canvas.height;
    if (goToSleep) {
      drawGoToSleep(ctx, w, h, t, 3.7);
      mon3.texture.needsUpdate = true;
      return;
    }

    ctx.fillStyle = PALETTE_HEX.carbonBlack;
    ctx.fillRect(0, 0, w, h);

    // Subtle technical oscilloscope reticle grid
    ctx.strokeStyle = 'rgba(0, 229, 138, 0.14)';
    ctx.lineWidth = 1;
    for (let x = 24; x < w; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, 12);
      ctx.lineTo(x, h - 12);
      ctx.stroke();
    }
    for (let y = 24; y < h; y += 36) {
      ctx.beginPath();
      ctx.moveTo(12, y);
      ctx.lineTo(w - 12, y);
      ctx.stroke();
    }

    // Periodically drop 1–3 cortical geometry sectors to visualize neural decay/fatigue
    const dropPhase = Math.sin(t * 0.48) * Math.sin(t * 1.13);
    const dropSectorA = dropPhase > 0.35 ? Math.floor(t * 0.9) % 8 : -1;
    const dropSectorB = dropPhase > 0.62 ? (dropSectorA + 3) % 8 : -1;

    const rotY = t * 0.44;
    const rotX = 0.28 + Math.sin(t * 0.3) * 0.12;
    const cy = Math.cos(rotY);
    const sy = Math.sin(rotY);
    const cx = Math.cos(rotX);
    const sx = Math.sin(rotX);

    const projX = new Float32Array(brainVerts.length);
    const projY = new Float32Array(brainVerts.length);
    const projZ = new Float32Array(brainVerts.length);

    const scale = Math.min(w, h) * 0.39;
    for (let i = 0; i < brainVerts.length; i++) {
      const v = brainVerts[i];
      const rx = v.x * cy - v.z * sy;
      const rz1 = v.x * sy + v.z * cy;
      const ry = v.y * cx - rz1 * sx;
      const rz = v.y * sx + rz1 * cx;
      const persp = 2.6 / (2.6 - rz);
      projX[i] = w * 0.5 + rx * scale * persp;
      projY[i] = h * 0.49 - ry * scale * persp;
      projZ[i] = rz;
    }

    ctx.lineWidth = 1.65;
    for (let i = 0; i < brainEdges.length; i++) {
      const [a, b, sec] = brainEdges[i];
      if (sec === dropSectorA || sec === dropSectorB) continue;
      const depth = (projZ[a] + projZ[b]) * 0.5;
      ctx.strokeStyle = depth > 0.05 ? PALETTE_HEX.phosphorGreen : 'rgba(0, 229, 138, 0.52)';
      ctx.beginPath();
      ctx.moveTo(projX[a], projY[a]);
      ctx.lineTo(projX[b], projY[b]);
      ctx.stroke();
    }

    // Highlight hot-magenta neural spark / glitch nodes near missing sector boundary
    if (dropSectorA >= 0) {
      ctx.fillStyle = PALETTE_HEX.hotMagenta;
      for (let i = 0; i < brainVerts.length; i += 9) {
        if (brainVerts[i].sector === dropSectorA) {
          ctx.fillRect(projX[i] - 2, projY[i] - 2, 4, 4);
        }
      }
    }

    // HUD annotations
    ctx.fillStyle = PALETTE_HEX.phosphorGreen;
    ctx.font = '600 11px "IBM Plex Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('CORTEX.MESH // 03:47', 16, 22);
    ctx.fillStyle = dropSectorA >= 0 ? PALETTE_HEX.hotMagenta : PALETTE_HEX.amber;
    ctx.fillText(dropSectorA >= 0 ? 'SECTOR LOSS DETECTED' : 'SYNAPTIC LOAD: 98.4%', 16, h - 16);

    mon3.texture.needsUpdate = true;
  }

  // ============================================================================
  // MONITOR 4: MAGENTA TV STATIC + SINGLE AMBER SIGNAL (Far-Left Sony PVM Cube)
  // ============================================================================
  const mon4 = buildCRTUnit({
    width: 0.44,
    height: 0.41,
    depth: 0.42,
    screenW: 0.34,
    screenH: 0.28,
    tint: PALETTE.hotMagenta,
    hasPedestal: false,
    hasRackHandles: true,
    canvasW: 260,
    canvasH: 210,
    scanlineCount: 118,
  });
  mon4.unit.position.set(-1.38, 0.0, -0.14);
  mon4.unit.rotation.y = 0.48;
  deskGroup.add(mon4.unit);

  const staticImg = mon4.ctx.createImageData(mon4.canvas.width, mon4.canvas.height);

  function renderStaticAndSignal(t, goToSleep) {
    const { ctx, canvas } = mon4;
    const w = canvas.width;
    const h = canvas.height;
    if (goToSleep) {
      drawGoToSleep(ctx, w, h, t, 4.9);
      mon4.texture.needsUpdate = true;
      return;
    }

    // Crisp hot-magenta & carbon-black television snow (2x2 texel grain for sharp retro feel)
    const data = staticImg.data;
    let seed = ((Math.floor(t * 24) * 2654435761) >>> 0) ^ 0x9e3779b9;
    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const v = (seed >>> 24) / 255;
        let r = 16;
        let g = 16;
        let b = 18;
        if (v > 0.66) {
          r = 240;
          g = 0;
          b = 145;
        } else if (v > 0.52) {
          r = 95;
          g = 12;
          b = 88;
        } else if (v > 0.94) {
          r = 232;
          g = 228;
          b = 220;
        }
        for (let dy = 0; dy < 2 && y + dy < h; dy++) {
          for (let dx = 0; dx < 2 && x + dx < w; dx++) {
            const idx = ((y + dy) * w + (x + dx)) * 4;
            data[idx] = r;
            data[idx + 1] = g;
            data[idx + 2] = b;
            data[idx + 3] = 255;
          }
        }
      }
    }
    ctx.putImageData(staticImg, 0, 0);

    // Dark horizontal carrier band slicing through the magenta snow
    const midY = h * 0.52 + Math.sin(t * 0.7) * 4;
    ctx.fillStyle = 'rgba(16, 16, 18, 0.78)';
    ctx.fillRect(0, midY - 14, w, 28);

    // Single taut horizontal amber signal wave with subtle occasional heartbeat spike
    ctx.strokeStyle = PALETTE_HEX.amber;
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    const pulseX = ((t * 0.34) % 1.0) * w;
    for (let x = 0; x <= w; x += 3) {
      const dx = (x - pulseX) / 14;
      const spike = Math.exp(-dx * dx) * Math.sin(dx * 3.8) * 16;
      const jitter = Math.sin(x * 0.16 + t * 18.0) * 1.4;
      const y = midY + spike + jitter;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Inner bone-white razor core of the amber signal
    ctx.strokeStyle = PALETTE_HEX.boneWhite;
    ctx.lineWidth = 1.0;
    ctx.stroke();

    mon4.texture.needsUpdate = true;
  }

  const monitorList = [mon1, mon2, mon3, mon4];
  const screenMeshes = monitorList.map((m, i) => {
    m.screenMesh.userData.monitorIndex = i;
    return m.screenMesh;
  });

  // Throttle heavy 2D canvas redraws gracefully (~24fps on CRT canvases, preserving crisp 60fps WebGL!)
  let accumCanvasDt = 1.0;

  function triggerHoverGlitch(index, strength = 1.0) {
    if (index >= 0 && index < monitorList.length) {
      monitorList[index].hoverGlitch = Math.max(monitorList[index].hoverGlitch, strength);
    }
  }

  function triggerSignalLoss(index, strength = 1.0) {
    if (index >= 0 && index < monitorList.length) {
      monitorList[index].signalLoss = Math.max(monitorList[index].signalLoss, strength);
    }
  }

  // World-space bounce light sync scratch vectors
  const _m2World = new THREE.Vector3();
  const _m4World = new THREE.Vector3();

  function update(dt, worldTime, { goToSleep = false, forceRedraw = false } = {}) {
    // Sync CRT phosphor bounce light positions in world space
    mon2.screenMesh.getWorldPosition(_m2World);
    sharedUniforms.uCrtGreenPos.value.copy(_m2World);
    mon4.screenMesh.getWorldPosition(_m4World);
    sharedUniforms.uCrtMagentaPos.value.copy(_m4World);

    // Subtle organic CRT luminance flicker
    sharedUniforms.uCrtGreenIntensity.value = (goToSleep ? 0.45 : 0.92) + Math.sin(worldTime * 11.3) * 0.05;
    sharedUniforms.uCrtMagentaIntensity.value = (goToSleep ? 1.1 : 0.68) + Math.sin(worldTime * 17.7) * 0.08;

    // Decay glitch & signal-loss pulses cleanly
    const decay = Math.exp(-dt * 4.5);
    for (let i = 0; i < monitorList.length; i++) {
      const m = monitorList[i];
      m.hoverGlitch *= decay;
      m.signalLoss *= Math.exp(-dt * 2.2);
      m.crtMat.uniforms.uGlitch.value = m.hoverGlitch;
      m.crtMat.uniforms.uSignalLoss.value = m.signalLoss;
    }

    accumCanvasDt += dt;
    if (forceRedraw || accumCanvasDt >= 1 / 24) {
      accumCanvasDt = 0;
      renderSpiral(worldTime, goToSleep);
      renderTerminal(worldTime, goToSleep);
      renderBrain(worldTime, goToSleep);
      renderStaticAndSignal(worldTime, goToSleep);
    }
  }

  // Ensure initial frame has sharp rendered textures immediately
  update(0.1, 1.0, { forceRedraw: true });

  return {
    monitorList,
    screenMeshes,
    triggerHoverGlitch,
    triggerSignalLoss,
    update,
  };
}
