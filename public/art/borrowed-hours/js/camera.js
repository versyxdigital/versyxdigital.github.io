import * as THREE from 'three';

/**
 * Fixed cinematic compressed-perspective camera composed around a strong central square,
 * extending cleanly into widescreen displays and carefully framing portrait mobile screens
 * without ever stretching or cropping the central figure and flame.
 */
export function createCinematicCamera() {
  const camera = new THREE.PerspectiveCamera(25, 1, 0.25, 45);

  // Composition anchor: subtly elevated three-quarter front-right view so we see:
  // - Foreground right/center: slumped programmer in profile/3/4 arching back, towering flame crowning the center
  // - Midground center/left: cluttered retro-futuristic desk & 4 angled vintage CRTs glowing behind them
  // - Background wide: vast LIFE / USD chart dissolving seamlessly into carbon black
  const basePos = new THREE.Vector3(3.65, 2.52, 9.65);
  const baseTarget = new THREE.Vector3(-0.08, 1.48, -0.25);

  const currentOffset = new THREE.Vector3();
  const targetOffset = new THREE.Vector3();
  const currentLookOffset = new THREE.Vector3();
  const targetLookOffset = new THREE.Vector3();
  const _dir = new THREE.Vector3();
  const _lookAt = new THREE.Vector3();

  let distanceScale = 1.0;
  let verticalShift = 0.0;

  function resize(width, height) {
    const aspect = width / Math.max(height, 1);
    camera.aspect = aspect;

    // Preserve the entire hero square (~3.8 units tall x 3.8 units wide) across any aspect ratio:
    // - On widescreen (>= 1.0): standard framing expands gracefully horizontally into the LIFE/USD void
    // - On portrait mobile (< 1.0): gently pull back & adjust FOV so figure, flame, and desk all stay intact
    if (aspect < 1.0) {
      const portraitTightness = THREE.MathUtils.clamp(1.0 / aspect, 1.0, 2.35);
      camera.fov = THREE.MathUtils.lerp(25.5, 31.0, (portraitTightness - 1.0) / 1.35);
      distanceScale = 1.0 + (portraitTightness - 1.0) * 0.42;
      verticalShift = (portraitTightness - 1.0) * 0.08;
    } else if (aspect > 1.78) {
      camera.fov = 24.5;
      distanceScale = 0.98;
      verticalShift = 0.0;
    } else {
      camera.fov = 25.0;
      distanceScale = 1.0;
      verticalShift = 0.0;
    }

    camera.updateProjectionMatrix();
    applyCamera();
  }

  function setParallaxTarget(normX, normY) {
    // Extremely restrained parallax (preserves the living-illustration framing)
    targetOffset.set(normX * 0.42, normY * 0.24, -Math.abs(normX) * 0.08);
    targetLookOffset.set(normX * 0.11, normY * 0.07, 0);
  }

  function applyCamera() {
    _dir.subVectors(basePos, baseTarget);
    camera.position
      .copy(baseTarget)
      .addScaledVector(_dir, distanceScale)
      .add(currentOffset);
    camera.position.y += verticalShift;

    _lookAt.copy(baseTarget).add(currentLookOffset);
    _lookAt.y += verticalShift * 0.4;
    camera.lookAt(_lookAt);
  }

  function update(dt, reducedMotion = false) {
    if (reducedMotion) {
      currentOffset.set(0, 0, 0);
      currentLookOffset.set(0, 0, 0);
    } else {
      // Smooth damped inertia
      const k = 1.0 - Math.exp(-dt * 2.4);
      currentOffset.lerp(targetOffset, k);
      currentLookOffset.lerp(targetLookOffset, k);
    }
    applyCamera();
  }

  return { camera, resize, setParallaxTarget, update };
}
