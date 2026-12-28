import { HERO_VOXELS, SATELLITE_VOXELS, type Voxel } from './heroCubeData';
import styles from './HeroCube.module.css';

const COS30 = Math.cos(Math.PI / 6);
const SIN30 = 0.5;
const SCALE = 42;
const CENTER_X = 280;
const CENTER_Y = 278;

interface Pt {
  x: number;
  y: number;
}

function iso(x: number, y: number, z: number): Pt {
  return {
    x: CENTER_X + (x - z) * COS30 * SCALE,
    y: CENTER_Y + (x + z) * SIN30 * SCALE - y * SCALE * 0.96,
  };
}

function cubePolygons(x: number, y: number, z: number, half: number, height: number) {
  const y0 = y - half;
  const y1 = y - half + height;
  const t0 = iso(x - half, y1, z - half);
  const t1 = iso(x + half, y1, z - half);
  const t2 = iso(x + half, y1, z + half);
  const t3 = iso(x - half, y1, z + half);
  const b1 = iso(x + half, y0, z - half);
  const b2 = iso(x + half, y0, z + half);
  const b3 = iso(x - half, y0, z + half);

  const pts = (list: Pt[]): string => list.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return {
    top: pts([t0, t1, t2, t3]),
    right: pts([t1, t2, b2, b1]),
    left: pts([t3, t2, b2, b3]),
  };
}

function shadeVoxel(voxel: Voxel) {
  if (voxel.kind === 'core') {
    return {
      top: '#ffffff',
      left: '#ececec',
      right: '#d2d2d2',
      stroke: 'rgba(255,255,255,0.9)',
    };
  }
  if (voxel.kind === 'accent') {
    return {
      top: '#f4f4f4',
      left: '#d4d4d4',
      right: '#a8a8a8',
      stroke: 'rgba(255,255,255,0.55)',
    };
  }
  // Dark matte cubes catch reflected light from the glowing core at y = -1.
  const coreProximity = Math.max(0, 1 - Math.abs(voxel.y - -1) * 0.45);
  const frontBoost = voxel.x + voxel.z > 1 ? 14 : 0;
  const topVal = Math.round(30 + voxel.tone * 14 + coreProximity * 18 + frontBoost * 0.4);
  const leftVal = Math.round(18 + voxel.tone * 10 + coreProximity * 22 + frontBoost * 0.6);
  const rightVal = Math.round(11 + voxel.tone * 8 + coreProximity * 16 + frontBoost * 0.5);
  return {
    top: `rgb(${topVal},${topVal},${topVal})`,
    left: `rgb(${leftVal},${leftVal},${leftVal})`,
    right: `rgb(${rightVal},${rightVal},${rightVal})`,
    stroke: `rgba(255,255,255,${(0.11 + coreProximity * 0.1).toFixed(2)})`,
  };
}

const LAYERS = [-2, -1, 0, 1, 2] as const;

const FLOOR_GRID_LINES = (() => {
  const lines: { x1: number; y1: number; x2: number; y2: number }[] = [];
  const floorY = -2.85;
  for (let i = -4; i <= 4; i++) {
    const a = iso(i, floorY, -4);
    const b = iso(i, floorY, 4);
    lines.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y });
    const c = iso(-4, floorY, i);
    const d = iso(4, floorY, i);
    lines.push({ x1: c.x, y1: c.y, x2: d.x, y2: d.y });
  }
  return lines;
})();

const FLOOR_DOTS = (() => {
  const dots: { x: number; y: number; r: number; o: number }[] = [];
  const floorY = -2.85;
  for (let x = -4; x <= 4; x++) {
    for (let z = -4; z <= 4; z++) {
      const dist = Math.hypot(x, z);
      if (dist > 4.6) continue;
      const p = iso(x, floorY, z);
      const o = Math.max(0.12, 0.72 - dist * 0.14);
      dots.push({ x: p.x, y: p.y, r: dist < 2.6 ? 1.5 : 1.1, o });
    }
  }
  return dots;
})();

/**
 * Crisp static isometric SVG rendering of the Versyx hero cube sculpture.
 * Visible immediately during SSR, without JavaScript, without WebGL, and
 * before the lazy WebGL scene finishes mounting.
 */
export function HeroCubeFallback({ hidden = false }: { hidden?: boolean }) {
  return (
    <svg
      className={`${styles.fallbackSvg} ${hidden ? styles.fallbackHidden : ''}`}
      viewBox="0 0 560 540"
      width="560"
      height="540"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id="versyx-core-glow" cx="50%" cy="56%" r="44%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.42" />
          <stop offset="32%" stopColor="#ececec" stopOpacity="0.16" />
          <stop offset="68%" stopColor="#ffffff" stopOpacity="0.03" />
          <stop offset="100%" stopColor="#060606" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="versyx-floor-mask" cx="50%" cy="62%" r="46%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="70%" stopColor="#ffffff" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <mask id="versyx-grid-fade">
          <rect width="560" height="540" fill="url(#versyx-floor-mask)" />
        </mask>
        <filter id="versyx-soft-bloom" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
      </defs>

      {/* Subtle isometric grid plane beneath the sculpture */}
      <g mask="url(#versyx-grid-fade)">
        {FLOOR_GRID_LINES.map((line, i) => (
          <line
            key={i}
            x1={line.x1.toFixed(1)}
            y1={line.y1.toFixed(1)}
            x2={line.x2.toFixed(1)}
            y2={line.y2.toFixed(1)}
            stroke="#2a2a2a"
            strokeWidth="0.9"
          />
        ))}
        {FLOOR_DOTS.map((dot, i) => (
          <circle key={i} cx={dot.x.toFixed(1)} cy={dot.y.toFixed(1)} r={dot.r} fill="#ececec" opacity={dot.o.toFixed(2)} />
        ))}
      </g>

      {/* Ambient core illumination halo */}
      <ellipse cx="280" cy="306" rx="185" ry="135" fill="url(#versyx-core-glow)" />

      {/* Layered isometric voxels drawn back-to-front per layer */}
      {LAYERS.map((layerY) => {
        const layerVoxels = HERO_VOXELS.filter((v) => v.y === layerY).sort((a, b) => a.x + a.z - (b.x + b.z));
        return (
          <g key={layerY} className={styles.svgLayer} data-layer={layerY}>
            {layerY === -1 && (
              <ellipse cx="280" cy="316" rx="108" ry="62" fill="#ffffff" opacity="0.28" filter="url(#versyx-soft-bloom)" />
            )}
            {layerVoxels.map((voxel) => {
              const half = 0.44;
              const polys = cubePolygons(voxel.x, voxel.y * 0.92, voxel.z, half, half * 2 * voxel.scaleY);
              const colours = shadeVoxel(voxel);
              return (
                <g key={`${voxel.x},${voxel.y},${voxel.z}`}>
                  <polygon points={polys.left} fill={colours.left} stroke={colours.stroke} strokeWidth="0.75" strokeLinejoin="round" />
                  <polygon points={polys.right} fill={colours.right} stroke={colours.stroke} strokeWidth="0.75" strokeLinejoin="round" />
                  <polygon points={polys.top} fill={colours.top} stroke={colours.stroke} strokeWidth="0.75" strokeLinejoin="round" />
                </g>
              );
            })}
          </g>
        );
      })}

      {/* Floating perimeter micro-cubes */}
      <g className={styles.svgSatellites}>
        {SATELLITE_VOXELS.map((sat, i) => {
          const half = sat.size * 0.5;
          const polys = cubePolygons(sat.x, sat.y, sat.z, half, sat.size);
          return (
            <g key={i} opacity={sat.bright ? 0.92 : 0.78}>
              <polygon
                points={polys.left}
                fill={sat.bright ? '#d8d8d8' : '#181818'}
                stroke={sat.bright ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.22)'}
                strokeWidth="0.7"
              />
              <polygon
                points={polys.right}
                fill={sat.bright ? '#b0b0b0' : '#101010'}
                stroke={sat.bright ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.22)'}
                strokeWidth="0.7"
              />
              <polygon
                points={polys.top}
                fill={sat.bright ? '#ffffff' : '#262626'}
                stroke={sat.bright ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.26)'}
                strokeWidth="0.7"
              />
            </g>
          );
        })}
      </g>
    </svg>
  );
}
