import * as THREE from 'three';
import { createAnimationDirector } from './animation.js';
import { createCinematicCamera } from './camera.js';
import { createCharacterAndChair } from './character.js';
import { createLifeChart } from './chart.js';
import { createEnvironment } from './environment.js';
import { createBurningMind } from './flame.js';
import { createInteractions } from './interactions.js';
import { createInnerMonologue } from './monologue.js';
import { createMonitors } from './monitors.js';
import { createSharedUniforms } from './palette.js';
import { createSceneContext } from './scene.js';
import { createMaterialFactory, createPostProcess, loadShaders } from './shaders.js';

/**
 * Entry point for "Borrowed Hours" — an autonomous contemporary digital artwork.
 */
async function init() {
  const canvas = document.getElementById('art-canvas');
  const fallback = document.getElementById('webgl-fallback');
  if (!canvas) return;

  const showFallback = () => {
    canvas.style.display = 'none';
    if (fallback) fallback.hidden = false;
  };

  const ctx = createSceneContext(canvas);
  if (!ctx) {
    showFallback();
    return;
  }

  const { renderer, scene } = ctx;
  const params = new URLSearchParams(window.location.search);
  const forcedEvent = params.get('event');
  const debugCam = params.get('cam');
  const startTimeOffset = Number(params.get('t') || '0') || 0;

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = motionQuery.matches;

  let shaders;
  try {
    shaders = await loadShaders();
  } catch {
    renderer.dispose();
    showFallback();
    return;
  }

  const sharedUniforms = createSharedUniforms();
  const materials = createMaterialFactory(shaders, sharedUniforms);
  const cameraController = createCinematicCamera();
  const postProcess = createPostProcess(renderer, shaders, sharedUniforms, { reducedMotion });

  // Assemble the 3D world in intentional compositional layers
  const environment = createEnvironment(materials, sharedUniforms);
  scene.add(environment.envRoot);

  const monitors = createMonitors(materials, sharedUniforms, environment.desktopSurface);

  const character = createCharacterAndChair(materials);
  scene.add(character.root);

  const burningMind = createBurningMind(materials, sharedUniforms, character.headCrownAnchor, scene);

  const lifeChart = createLifeChart(sharedUniforms, scene);
  const monologue = createInnerMonologue(sharedUniforms, scene);

  const interactions = createInteractions({
    canvas,
    cameraController,
    monitors,
    sharedUniforms,
  });

  const director = createAnimationDirector({
    sharedUniforms,
    monitors,
    forcedEvent,
  });

  // Optional inspection camera angles purely for off-screen QA verification (?cam=...)
  function applyDebugCameraIfRequested() {
    if (!debugCam) return;
    if (debugCam === 'close-figure') {
      cameraController.camera.fov = 24;
      cameraController.camera.position.set(2.35, 1.42, 4.45);
      cameraController.camera.lookAt(0.42, 0.86, 0.82);
      cameraController.camera.updateProjectionMatrix();
    } else if (debugCam === 'close-flame') {
      cameraController.camera.fov = 24;
      cameraController.camera.position.set(1.85, 2.25, 4.35);
      cameraController.camera.lookAt(0.18, 2.02, 0.45);
      cameraController.camera.updateProjectionMatrix();
    } else if (debugCam === 'close-desk') {
      cameraController.camera.fov = 25;
      cameraController.camera.position.set(1.25, 1.95, 3.65);
      cameraController.camera.lookAt(-0.35, 1.02, -0.72);
      cameraController.camera.updateProjectionMatrix();
    } else if (debugCam === 'close-trainers') {
      cameraController.camera.fov = 22;
      cameraController.camera.position.set(2.10, 0.65, 3.40);
      cameraController.camera.lookAt(0.88, 0.24, 1.38);
      cameraController.camera.updateProjectionMatrix();
    }
  }

  // Adaptive quality & capped DPR management
  let qualityScale = 1.0;
  let currentDpr = 1.0;

  function computeTargetDpr() {
    const isNarrow = window.innerWidth < 768;
    const maxCap = isNarrow ? 1.5 : 2.0;
    return Math.max(0.75, Math.min(window.devicePixelRatio || 1, maxCap) * qualityScale);
  }

  function handleResize() {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    currentDpr = computeTargetDpr();
    renderer.setPixelRatio(currentDpr);
    renderer.setSize(w, h, false);
    cameraController.resize(w, h);
    postProcess.resize(w, h, currentDpr);
    applyDebugCameraIfRequested();
  }

  handleResize();
  window.addEventListener('resize', handleResize);
  window.addEventListener('orientationchange', handleResize);

  // Wait softly for local monospace fonts so canvas textures render crisp IBM Plex Mono glyphs
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      monitors.update(0.05, sharedUniforms.uWorldTime.value, { forceRedraw: true });
      lifeChart.update(0.05, sharedUniforms.uWorldTime.value, { forceRedraw: true });
    });
  }

  // Advance deterministic seed time offset if requested (for multi-timestamp QA)
  if (startTimeOffset > 0) {
    const step = 0.2;
    for (let t = 0; t < startTimeOffset; t += step) {
      director.update(step, { reducedMotion: false });
    }
  }

  let rafId = 0;
  let lastFrameMs = performance.now();
  let paused = document.hidden;
  let slowFrames = 0;
  let fastFrames = 0;

  function tick(nowMs) {
    if (paused) return;
    rafId = requestAnimationFrame(tick);

    const rawDt = (nowMs - lastFrameMs) * 0.001;
    lastFrameMs = nowMs;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.08);

    // Gentle adaptive quality scaling if sustained frame times exceed budget (> 28ms)
    if (rawDt > 0.028 && rawDt < 0.25) {
      slowFrames++;
      fastFrames = 0;
      if (slowFrames > 45 && qualityScale > 0.72) {
        qualityScale = Math.max(0.7, qualityScale - 0.15);
        if (qualityScale <= 0.75) postProcess.setBloomEnabled(false);
        handleResize();
        slowFrames = 0;
      }
    } else if (rawDt < 0.019) {
      fastFrames++;
      slowFrames = 0;
      if (fastFrames > 240 && qualityScale < 1.0) {
        qualityScale = Math.min(1.0, qualityScale + 0.1);
        if (qualityScale > 0.85) postProcess.setBloomEnabled(true);
        handleResize();
        fastFrames = 0;
      }
    }

    const state = director.update(dt, { reducedMotion });
    const ptr = interactions.update(dt, reducedMotion);

    if (!debugCam) {
      cameraController.update(dt, reducedMotion);
    }

    character.update(state.worldTime, state.twitchAmt, state.reachAmt);
    scene.updateMatrixWorld();

    burningMind.update(dt, state.flameTime, state.worldTime, ptr.pointerWorld, ptr.pointerSpeed);
    environment.update(dt, state.worldTime, {
      lampFlicker: state.lampFlicker,
      clockAccel: state.clockAccel,
      noteLift: state.noteLift,
      receiptStep: state.receiptStep,
      timeScale: state.timeScale,
    });
    monitors.update(dt, state.worldTime, { goToSleep: state.goToSleep });
    lifeChart.update(dt, state.worldTime, {
      timeScale: state.timeScale,
      crashAmount: state.crashAmount,
    });
    monologue.update(dt, state.worldTime, {
      timeScale: state.timeScale,
      reducedMotion,
    });

    postProcess.render(scene, cameraController.camera);
  }

  function startLoop() {
    if (rafId) return;
    lastFrameMs = performance.now();
    rafId = requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  document.addEventListener('visibilitychange', () => {
    paused = document.hidden;
    if (paused) stopLoop();
    else startLoop();
  });

  motionQuery.addEventListener('change', (e) => {
    reducedMotion = e.matches;
    if (reducedMotion) {
      // Render one pristine static frame immediately
      tick(performance.now());
    }
  });

  // Render an immediate crisp frame before starting the RAF loop
  const initState = director.update(0.016, { reducedMotion });
  character.update(initState.worldTime, 0, 0);
  scene.updateMatrixWorld();
  burningMind.update(0.016, initState.flameTime, initState.worldTime, null, 0);
  environment.update(0.016, initState.worldTime, { timeScale: 1 });
  monitors.update(0.016, initState.worldTime, { goToSleep: initState.goToSleep, forceRedraw: true });
  lifeChart.update(0.016, initState.worldTime, { crashAmount: initState.crashAmount, forceRedraw: true });
  postProcess.render(scene, cameraController.camera);

  if (!paused) startLoop();

  // Clean up neatly on unload
  window.addEventListener('pagehide', () => {
    stopLoop();
    interactions.dispose();
    postProcess.dispose();
    renderer.dispose();
  });
}

init();
