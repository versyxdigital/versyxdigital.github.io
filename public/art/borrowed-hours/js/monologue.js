import * as THREE from 'three';
import { PALETTE_HEX } from './palette.js';
import { createRng } from './sculpt.js';

/**
 * The Inner Monologue:
 * Tiny fragments of animated monospace typography drifting quietly across selected
 * areas of the dark negative space as though the programmer's subconscious is leaking
 * into the room.
 *
 * Only 3–5 fragments are visible simultaneously. Text types itself, hesitates, occasionally
 * corrupts glyphs briefly, lingers, and erases itself quietly.
 */
export function createInnerMonologue(sharedUniforms, scene) {
  const rng = createRng(34718);

  const FRAGMENTS = [
    { lines: ['just one more thing_'], color: PALETTE_HEX.phosphorGreen },
    { lines: ['tomorrow will be different'], color: PALETTE_HEX.boneWhite },
    { lines: ['sleep postponed successfully'], color: PALETTE_HEX.amber },
    { lines: ['remaining_time -= ambition;'], color: PALETTE_HEX.phosphorGreen },
    { lines: ['while (awake) {', '    create();', '    forgetToLive();', '}'], color: PALETTE_HEX.phosphorGreen },
    { lines: ['03:47:18 AM'], color: PALETTE_HEX.amber },
    { lines: ['memory allocation failed'], color: PALETTE_HEX.hotMagenta },
    { lines: ['TODO: call someone'], color: PALETTE_HEX.boneWhite },
    { lines: ['productivity +184%', 'happiness   -63%'], color: PALETTE_HEX.amber },
    { lines: ['when did it get so late?'], color: PALETTE_HEX.boneWhite },
    { lines: ['everything is fine.', 'everything is fine.', 'everything is fine.'], color: PALETTE_HEX.hotMagenta },
    { lines: ['process still running_'], color: PALETTE_HEX.phosphorGreen },
    { lines: ['exit code: 0 (lies)'], color: PALETTE_HEX.boneWhite },
    { lines: ['// do not touch until morning'], color: PALETTE_HEX.phosphorGreen },
    { lines: ['hours_borrowed++;'], color: PALETTE_HEX.amber },
  ];

  const GLITCH_CHARS = '░▒▓#/0x%$!^?';

  // 8 carefully selected open Carbon-Black void pockets around the composition
  // (clear of figure, flame, CRTs, desk legs, and major candlesticks!)
  const SLOTS = [
    { pos: [-2.42, 2.15, -1.35], rotY: 0.24, w: 1.32, h: 0.48 }, // Mid-upper-left void below candlesticks
    { pos: [-2.85, 1.35, -1.10], rotY: 0.28, w: 1.30, h: 0.48 }, // Far mid-left void beside lamp/PVM
    { pos: [1.85, 2.86, -1.60], rotY: 0.16, w: 1.38, h: 0.52 },  // Open upper-right dark void above chart drop
    { pos: [2.25, 1.54, -0.85], rotY: 0.12, w: 1.32, h: 0.48 },  // Open mid-right void past desk fan
    { pos: [-1.18, 2.66, -1.65], rotY: 0.22, w: 1.36, h: 0.48 }, // Open pocket between flame and floating cable
    { pos: [-1.92, 0.28, 0.55], rotY: 0.30, w: 1.28, h: 0.44 },  // Lower-left dark floor abyss
    { pos: [2.42, 0.52, 0.25], rotY: 0.14, w: 1.30, h: 0.44 },   // Lower-right void well clear of outstretched trainers
    { pos: [1.18, 3.16, -2.10], rotY: 0.18, w: 1.36, h: 0.48 },  // High upper-right void
  ];

  const MAX_ACTIVE = 4;
  const group = new THREE.Group();
  scene.add(group);

  let nextFragIdx = 0;

  const slotStates = SLOTS.map((slot, i) => {
    const canvas = document.createElement('canvas');
    canvas.width = 440;
    canvas.height = 160;
    const ctx = canvas.getContext('2d');
    const texture = new THREE.CanvasTexture(canvas);
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.colorSpace = THREE.SRGBColorSpace;

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uMap: { value: texture },
        uOpacity: { value: 0.64 },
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
        uniform sampler2D uMap;
        uniform float uOpacity;
        uniform float uColorDrain;
        varying vec2 vUv;
        void main() {
          vec4 tex = texture2D(uMap, vUv);
          float a = tex.a * uOpacity;
          if (a < 0.01) discard;
          vec3 col = tex.rgb;
          if (uColorDrain > 0.001) {
            float g = dot(col, vec3(0.299, 0.587, 0.114));
            col = mix(col, vec3(0.91, 0.894, 0.863) * smoothstep(0.05, 0.8, g), uColorDrain);
          }
          gl_FragColor = vec4(col, a);
        }
      `,
    });

    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(slot.w, slot.h), mat);
    mesh.position.set(slot.pos[0], slot.pos[1], slot.pos[2]);
    mesh.rotation.y = slot.rotY;
    group.add(mesh);

    // Seed 4 slots active immediately at staggered stages so first frame already has quiet discoverable text!
    const startActive = i === 0 || i === 2 || i === 4 || i === 6;
    const frag = FRAGMENTS[(i * 2) % FRAGMENTS.length];
    const fullStr = frag.lines.join('\n');

    return {
      mesh,
      mat,
      canvas,
      ctx,
      texture,
      baseY: slot.pos[1],
      phase: startActive ? (i === 0 ? 'holding' : 'typing') : 'idle',
      frag,
      fullStr,
      visibleChars: startActive ? (i === 0 ? fullStr.length : Math.floor(fullStr.length * 0.65)) : 0,
      timer: startActive ? (i === 0 ? 4.0 : 0.15) : 2.5 + rng() * 6.5,
      glitchChars: 0,
      dirty: true,
    };
  });

  function countActive() {
    let n = 0;
    for (let i = 0; i < slotStates.length; i++) {
      if (slotStates[i].phase !== 'idle') n++;
    }
    return n;
  }

  function pickFragment() {
    const f = FRAGMENTS[nextFragIdx % FRAGMENTS.length];
    nextFragIdx++;
    return f;
  }

  function redrawSlot(s, worldTime) {
    const { ctx, canvas } = s;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (s.phase === 'idle' || s.visibleChars <= 0) {
      s.texture.needsUpdate = true;
      return;
    }

    let text = s.fullStr.slice(0, s.visibleChars);

    // Brief subtle subconscious glyph corruption
    if (s.glitchChars > 0 && text.length > 3) {
      const arr = text.split('');
      const idx = Math.floor(rng() * (arr.length - 1));
      if (arr[idx] !== '\n') {
        arr[idx] = GLITCH_CHARS[Math.floor(rng() * GLITCH_CHARS.length)];
      }
      text = arr.join('');
    }

    const lines = text.split('\n');
    ctx.font = '500 17.5px "IBM Plex Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = s.frag.color;

    const lineH = 24;
    const startY = Math.max(10, (canvas.height - lines.length * lineH) * 0.5);

    for (let i = 0; i < lines.length; i++) {
      const isLast = i === lines.length - 1;
      const showCursor = isLast && (s.phase === 'typing' || Math.floor(worldTime * 2.2) % 2 === 0);
      const suffix = showCursor && !lines[i].endsWith('_') ? '█' : '';
      ctx.fillText(lines[i] + suffix, 14, startY + i * lineH);
    }

    s.texture.needsUpdate = true;
  }

  // Initial paint for immediate frame readiness
  slotStates.forEach((s) => redrawSlot(s, 0));

  let blinkAccum = 0;

  function update(dt, worldTime, { timeScale = 1, reducedMotion = false } = {}) {
    if (reducedMotion) return;

    const stepDt = dt * timeScale;
    blinkAccum += stepDt;
    const forceBlink = blinkAccum >= 0.42;
    if (forceBlink) blinkAccum = 0;

    for (let i = 0; i < slotStates.length; i++) {
      const s = slotStates[i];
      // Whisper-subtle vertical breathing drift in the void
      s.mesh.position.y = s.baseY + Math.sin(worldTime * 0.35 + i * 1.4) * 0.025;

      s.timer -= stepDt;
      if (s.timer <= 0) {
        if (s.phase === 'idle') {
          if (countActive() < MAX_ACTIVE) {
            s.frag = pickFragment();
            s.fullStr = s.frag.lines.join('\n');
            s.visibleChars = 0;
            s.phase = 'typing';
            s.timer = 0.09;
            s.dirty = true;
          } else {
            s.timer = 2.0 + rng() * 3.5;
          }
        } else if (s.phase === 'typing') {
          s.visibleChars++;
          s.glitchChars = rng() < 0.06 ? 1 : 0;
          s.dirty = true;
          if (s.visibleChars >= s.fullStr.length) {
            s.phase = 'holding';
            s.glitchChars = 0;
            s.timer = 4.5 + rng() * 5.0;
          } else {
            // Human hesitation cadence: occasional slight pause mid-thought
            s.timer = rng() < 0.12 ? 0.38 + rng() * 0.55 : 0.065 + rng() * 0.075;
          }
        } else if (s.phase === 'holding') {
          if (rng() < 0.25 && s.glitchChars === 0) {
            s.glitchChars = 1;
            s.timer = 0.18;
            s.dirty = true;
          } else {
            s.glitchChars = 0;
            s.phase = 'erasing';
            s.timer = 0.05;
            s.dirty = true;
          }
        } else if (s.phase === 'erasing') {
          s.visibleChars--;
          s.dirty = true;
          if (s.visibleChars <= 0) {
            s.phase = 'idle';
            s.timer = 4.5 + rng() * 9.0;
          } else {
            s.timer = 0.032 + rng() * 0.025;
          }
        }
      }

      if (s.dirty || (forceBlink && s.phase === 'holding')) {
        redrawSlot(s, worldTime);
        s.dirty = false;
      }
    }
  }

  return { group, update };
}
