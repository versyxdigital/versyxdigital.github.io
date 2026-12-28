import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { detectWebgl, prefersReducedMotion, reducedMotionQuery } from '../system/env';
import type { CubeInteractionRef } from './HeroCubeCanvas';
import { HeroCubeFallback } from './HeroCubeFallback';
import styles from './HeroCube.module.css';

const HeroCubeCanvas = lazy(() => import('./HeroCubeCanvas'));

/**
 * Dedicated interactive hero artwork.
 *
 * Renders the static isometric SVG sculpture immediately (SSR, no-JS, and
 * no-WebGL fallback), then progressively enhances with a lazy-loaded WebGL
 * Three.js implementation where the cube's layers separate on hover and
 * respond to pointer illumination.
 */
export function HeroCube() {
  const stageRef = useRef<HTMLDivElement>(null);
  const interactionRef = useRef<CubeInteractionRef>({
    hovered: false,
    expanded: false,
    pointerX: 0,
    pointerY: 0,
  });

  const [webglReady, setWebglReady] = useState(false);
  const [mountWebgl, setMountWebgl] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const syncMotion = (): void => {
      const reduced = prefersReducedMotion();
      setReducedMotion(reduced);
      document.documentElement.dataset.motion = reduced ? 'reduced' : 'full';
    };
    syncMotion();

    const media = window.matchMedia(reducedMotionQuery);
    media.addEventListener('change', syncMotion);

    if (detectWebgl()) {
      setMountWebgl(true);
    }

    return () => {
      media.removeEventListener('change', syncMotion);
    };
  }, []);

  const updatePointer = (event: React.PointerEvent<HTMLDivElement>): void => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    interactionRef.current.pointerX = Math.max(-1, Math.min(1, nx));
    interactionRef.current.pointerY = Math.max(-1, Math.min(1, ny));
  };

  return (
    <div
      ref={stageRef}
      className={styles.stage}
      data-webgl={webglReady ? 'ready' : mountWebgl ? 'loading' : 'fallback'}
      aria-hidden="true"
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') {
          interactionRef.current.hovered = true;
          updatePointer(event);
        }
      }}
      onPointerMove={(event) => {
        if (event.pointerType === 'mouse') {
          updatePointer(event);
        }
      }}
      onPointerLeave={() => {
        interactionRef.current.hovered = false;
        interactionRef.current.pointerX = 0;
        interactionRef.current.pointerY = 0;
      }}
      onPointerUp={(event) => {
        if (event.pointerType !== 'mouse') {
          interactionRef.current.expanded = !interactionRef.current.expanded;
        }
      }}
    >
      <HeroCubeFallback hidden={webglReady} />

      {mountWebgl && (
        <div className={`${styles.canvasWrap} ${webglReady ? styles.canvasVisible : ''}`}>
          <Suspense fallback={null}>
            <HeroCubeCanvas
              interaction={interactionRef}
              reducedMotion={reducedMotion}
              onReady={() => setWebglReady(true)}
            />
          </Suspense>
        </div>
      )}
    </div>
  );
}
