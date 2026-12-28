import { describe, expect, it } from 'vitest';
import { GRID_MAX, GRID_MIN, HERO_VOXELS, LAYER_COUNT, SATELLITE_VOXELS, layerOffsetY } from './heroCubeData';

describe('hero cube voxel blueprint', () => {
  it('spans all five layers within the 5x5x5 grid bounds', () => {
    const layers = new Set<number>();
    const seen = new Set<string>();

    for (const voxel of HERO_VOXELS) {
      expect(voxel.x).toBeGreaterThanOrEqual(GRID_MIN);
      expect(voxel.x).toBeLessThanOrEqual(GRID_MAX);
      expect(voxel.y).toBeGreaterThanOrEqual(GRID_MIN);
      expect(voxel.y).toBeLessThanOrEqual(GRID_MAX);
      expect(voxel.z).toBeGreaterThanOrEqual(GRID_MIN);
      expect(voxel.z).toBeLessThanOrEqual(GRID_MAX);
      layers.add(voxel.y);

      const key = `${voxel.x},${voxel.y},${voxel.z}`;
      expect(seen.has(key), `duplicate voxel at ${key}`).toBe(false);
      seen.add(key);
    }

    expect(layers.size).toBe(LAYER_COUNT);
  });

  it('includes dark structural cubes, an illuminated internal core, and top accent cubes', () => {
    expect(HERO_VOXELS.some((v) => v.kind === 'dark')).toBe(true);
    expect(HERO_VOXELS.some((v) => v.kind === 'core')).toBe(true);
    expect(HERO_VOXELS.some((v) => v.kind === 'accent')).toBe(true);
    expect(SATELLITE_VOXELS.length).toBeGreaterThan(0);
  });

  it('separates upper and lower layers symmetrically around the centre when expanded', () => {
    expect(layerOffsetY(0, 1)).toBe(0);
    expect(layerOffsetY(2, 0)).toBe(0);
    expect(layerOffsetY(2, 1)).toBeGreaterThan(layerOffsetY(1, 1));
    expect(layerOffsetY(-2, 1)).toBe(-layerOffsetY(2, 1));
  });
});
