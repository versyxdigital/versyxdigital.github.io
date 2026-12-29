import * as THREE from 'three';

/**
 * Subtle, invisible environmental interactions with zero UI or instructions:
 * - Restrained mouse-based inertial camera parallax that gently drifts back on inactivity
 * - Hovering near the flame causes the upper curls to lean subtly toward the cursor
 * - Hovering across any CRT screen triggers a brief horizontal signal disturbance
 * - Moving the cursor through the drifting embers gently displaces them
 */
export function createInteractions({ canvas, cameraController, monitors, sharedUniforms }) {
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2(0, 0);
  const prevPointerWorld = new THREE.Vector3();
  const pointerWorld = new THREE.Vector3();
  const flamePlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.45);
  const targetLean = new THREE.Vector3();

  let pointerActive = false;
  let lastMoveTime = -100;
  let pointerSpeed = 0;
  let lastHoveredMonitor = -1;
  let needsRaycast = false;
  let hasPrevWorld = false;

  function onPointerMove(e) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    pointerActive = true;
    lastMoveTime = performance.now() * 0.001;
    needsRaycast = true;
  }

  function onPointerLeave() {
    pointerActive = false;
    lastHoveredMonitor = -1;
    hasPrevWorld = false;
    pointerSpeed = 0;
  }

  canvas.addEventListener('pointermove', onPointerMove, { passive: true });
  canvas.addEventListener('pointerleave', onPointerLeave, { passive: true });

  const _hitPoint = new THREE.Vector3();
  const _toFlame = new THREE.Vector3();

  function update(dt, reducedMotion = false) {
    if (reducedMotion) {
      cameraController.setParallaxTarget(0, 0);
      sharedUniforms.uFlameLean.value.set(0, 0, 0);
      pointerSpeed = 0;
      return { pointerWorld: null, pointerSpeed: 0 };
    }

    const nowSec = performance.now() * 0.001;
    const idleFor = nowSec - lastMoveTime;
    const isIdle = !pointerActive || idleFor > 4.2;

    if (isIdle) {
      cameraController.setParallaxTarget(0, 0);
      targetLean.set(0, 0, 0);
      pointerSpeed *= Math.exp(-dt * 8.0);
    } else {
      cameraController.setParallaxTarget(pointerNdc.x, pointerNdc.y);

      if (needsRaycast) {
        needsRaycast = false;
        raycaster.setFromCamera(pointerNdc, cameraController.camera);

        // Intersect plane passing through the burning mind & ember field
        flamePlane.constant = -sharedUniforms.uFlamePos.value.z;
        if (raycaster.ray.intersectPlane(flamePlane, _hitPoint)) {
          if (hasPrevWorld) {
            pointerSpeed = _hitPoint.distanceTo(prevPointerWorld) / Math.max(dt, 0.016);
          }
          prevPointerWorld.copy(_hitPoint);
          pointerWorld.copy(_hitPoint);
          hasPrevWorld = true;

          // Subtle flame lean when cursor approaches the burning mind
          _toFlame.subVectors(_hitPoint, sharedUniforms.uFlamePos.value);
          const dist = _toFlame.length();
          if (dist < 1.85) {
            const pull = Math.pow(1.0 - dist / 1.85, 1.4) * 0.34;
            targetLean.set(
              THREE.MathUtils.clamp(_toFlame.x, -1.0, 1.0) * pull,
              THREE.MathUtils.clamp(_toFlame.y, -0.6, 0.8) * pull * 0.5,
              THREE.MathUtils.clamp(_toFlame.z, -0.5, 0.5) * pull * 0.4,
            );
          } else {
            targetLean.set(0, 0, 0);
          }
        }

        // Hovering over a CRT screen causes a crisp brief signal disturbance
        const hits = raycaster.intersectObjects(monitors.screenMeshes, false);
        if (hits.length > 0) {
          const idx = hits[0].object.userData.monitorIndex;
          if (idx !== lastHoveredMonitor) {
            monitors.triggerHoverGlitch(idx, 0.85);
            lastHoveredMonitor = idx;
          } else {
            monitors.triggerHoverGlitch(idx, 0.28);
          }
        } else {
          lastHoveredMonitor = -1;
        }
      } else {
        pointerSpeed *= Math.exp(-dt * 6.0);
      }
    }

    // Smooth inertial flame lean
    const leanK = 1.0 - Math.exp(-dt * 3.4);
    sharedUniforms.uFlameLean.value.lerp(targetLean, leanK);

    return {
      pointerWorld: hasPrevWorld && !isIdle ? pointerWorld : null,
      pointerSpeed,
    };
  }

  function dispose() {
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerleave', onPointerLeave);
  }

  return { update, dispose };
}
