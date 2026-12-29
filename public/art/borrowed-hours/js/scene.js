import * as THREE from 'three';
import { PALETTE } from './palette.js';

/**
 * Creates the WebGLRenderer and Scene, or returns null when WebGL is unavailable
 * (or disabled via ?nowebgl for verification).
 */
export function createSceneContext(canvas) {
  const params = new URLSearchParams(window.location.search);
  if (params.has('nowebgl')) {
    return null;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
  } catch {
    return null;
  }

  if (!renderer.getContext()) {
    renderer.dispose();
    return null;
  }

  renderer.setClearColor(PALETTE.carbonBlack, 1.0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping; // Preserve strict graphic print palette separation
  renderer.autoClear = false;

  const scene = new THREE.Scene();
  scene.background = PALETTE.carbonBlack.clone();

  return { renderer, scene };
}
