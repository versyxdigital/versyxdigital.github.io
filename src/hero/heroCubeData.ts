/**
 * Shared architectural voxel blueprint for the Versyx Digital hero sculpture.
 *
 * A 5×5×5 composition of individual dark cubes forming one larger isometric
 * cube, sculpted with stepped outer terraces and an intensely illuminated
 * internal core layer. Shared by both the interactive WebGL implementation
 * (HeroCubeCanvas) and the static SVG fallback (HeroCubeFallback) so SSR,
 * no-JS, no-WebGL, and WebGL states depict the exact same centrepiece.
 */

export type VoxelKind = 'dark' | 'core' | 'accent';

export interface Voxel {
  /** Integer grid coordinates in [-2, 2]. */
  x: number;
  y: number;
  z: number;
  kind: VoxelKind;
  /** Subtle deterministic variation for visual depth (0..1). */
  tone: number;
  /** Individual height multiplier so the roof terrace reads sculpted. */
  scaleY: number;
  /** Per-voxel radial drift offset applied when layers separate on hover. */
  drift: number;
}

export const GRID_MIN = -2;
export const GRID_MAX = 2;
export const LAYER_COUNT = 5;

function hash3(x: number, y: number, z: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

/**
 * Hand-sculpted 5-layer architectural cube (y = -2 bottom to y = +2 top).
 * Each layer is a 5×5 string map (rows = z from -2 to +2, cols = x from -2 to +2):
 *   '.' = empty space
 *   'D' = dark matte charcoal cube
 *   'C' = luminous internal core cube
 *   'A' = bright accent / highlight cube
 */
const LAYER_BLUEPRINTS: readonly (readonly string[])[] = [
  // y = -2: foundation base with light corner chamfering
  [
    '.DDD.',
    'DDDDD',
    'DDDDD',
    'DDDDD',
    '.DDD.',
  ],
  // y = -1: illuminated internal core layer — bright inner heart shining out the front faces
  [
    'DDCDD',
    'DCCCD',
    'CCCCC',
    'DCCCC',
    'DDCCD',
  ],
  // y = 0: mid architectural body enclosing the upper rim of the glow
  [
    'DDDDD',
    'DDCDD',
    'DCCCD',
    'DDDDD',
    'DDDD.',
  ],
  // y = +1: sculpted upper body with recessed steps
  [
    '.DDD.',
    'DDDDD',
    'DDDDD',
    'DDADD',
    '.DDD.',
  ],
  // y = +2: asymmetric modular skyline crown with select luminous highlight blocks
  [
    '..A..',
    '.DAD.',
    'DDDD.',
    '.DD..',
    '.....',
  ],
];

export const HERO_VOXELS: readonly Voxel[] = (() => {
  const list: Voxel[] = [];
  for (let layerIdx = 0; layerIdx < LAYER_BLUEPRINTS.length; layerIdx++) {
    const y = layerIdx - 2;
    const rows = LAYER_BLUEPRINTS[layerIdx]!;
    for (let rz = 0; rz < rows.length; rz++) {
      const z = rz - 2;
      const row = rows[rz]!;
      for (let cx = 0; cx < row.length; cx++) {
        const ch = row[cx];
        if (!ch || ch === '.') continue;
        const x = cx - 2;
        const kind: VoxelKind = ch === 'C' ? 'core' : ch === 'A' ? 'accent' : 'dark';
        const h = hash3(x, y, z);
        const scaleY = kind === 'dark' && y === 2 ? 0.72 + h * 0.34 : kind === 'accent' ? 0.88 : 1;
        list.push({
          x,
          y,
          z,
          kind,
          tone: h,
          scaleY,
          drift: 0.04 + h * 0.08,
        });
      }
    }
  }
  return list;
})();

/** Small schematic floating micro-voxels around the upper perimeter. */
export interface SatelliteVoxel {
  x: number;
  y: number;
  z: number;
  size: number;
  bright: boolean;
}

export const SATELLITE_VOXELS: readonly SatelliteVoxel[] = [
  { x: -2.85, y: 1.9, z: 0.9, size: 0.34, bright: true },
  { x: 2.8, y: 1.5, z: -1.1, size: 0.3, bright: false },
  { x: -1.2, y: 2.95, z: -2.1, size: 0.28, bright: true },
  { x: 2.35, y: -0.35, z: 2.45, size: 0.26, bright: true },
  { x: -2.55, y: -0.9, z: 2.15, size: 0.32, bright: false },
  { x: 0.5, y: 3.1, z: 1.65, size: 0.22, bright: false },
];

/**
 * Pure helper computing layer vertical separation offset for hover state.
 * Exported and unit-tested so WebGL and fallback transitions stay predictable.
 */
export function layerOffsetY(layerY: number, expand: number): number {
  return layerY * expand * 0.42;
}
