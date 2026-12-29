import * as THREE from 'three';

/**
 * Restricted high-contrast gallery palette for "Borrowed Hours".
 * Black dominates the composition; colour is deployed with deliberate compositional weight.
 */
export const PALETTE_HEX = Object.freeze({
  carbonBlack: '#101012',
  charcoal: '#202022',
  phosphorGreen: '#00E58A',
  electricBlue: '#0066E8',
  hotMagenta: '#F00091',
  amber: '#F5A000',
  boneWhite: '#E8E4DC',
  deepViolet: '#49105F',
});

export const PALETTE = Object.freeze({
  carbonBlack: new THREE.Color(PALETTE_HEX.carbonBlack),
  charcoal: new THREE.Color(PALETTE_HEX.charcoal),
  phosphorGreen: new THREE.Color(PALETTE_HEX.phosphorGreen),
  electricBlue: new THREE.Color(PALETTE_HEX.electricBlue),
  hotMagenta: new THREE.Color(PALETTE_HEX.hotMagenta),
  amber: new THREE.Color(PALETTE_HEX.amber),
  boneWhite: new THREE.Color(PALETTE_HEX.boneWhite),
  deepViolet: new THREE.Color(PALETTE_HEX.deepViolet),
});

/**
 * Global lighting, atmospheric and rare-event uniforms shared across all custom GLSL materials.
 * Updated once per frame without per-frame allocations.
 */
export function createSharedUniforms() {
  return {
    uTime: { value: 0 },
    uWorldTime: { value: 0 }, // Freezes during the "time stops everywhere except the fire" rare event
    uFlameTime: { value: 0 }, // Continues running even when world time freezes
    uResolution: { value: new THREE.Vector2(1440, 900) },

    // Primary dynamic light: the towering woodblock flame where the head should be
    uFlamePos: { value: new THREE.Vector3(0.76, 1.56, 0.72) },
    uFlameColor: { value: new THREE.Color(PALETTE_HEX.amber) },
    uFlameSecondary: { value: new THREE.Color(PALETTE_HEX.hotMagenta) },
    uFlameIntensity: { value: 1.35 },

    // Secondary focused desk light: anglepoise lamp
    uLampPos: { value: new THREE.Vector3(-1.38, 1.62, -0.32) },
    uLampDir: { value: new THREE.Vector3(0.45, -0.82, 0.32).normalize() },
    uLampColor: { value: new THREE.Color(PALETTE_HEX.amber) },
    uLampIntensity: { value: 1.05 },

    // CRT phosphor bounce lights across the desk & figure back
    uCrtGreenPos: { value: new THREE.Vector3(-0.22, 1.24, -0.68) },
    uCrtGreenColor: { value: new THREE.Color(PALETTE_HEX.phosphorGreen) },
    uCrtGreenIntensity: { value: 0.92 },

    uCrtMagentaPos: { value: new THREE.Vector3(-1.26, 1.06, -0.45) },
    uCrtMagentaColor: { value: new THREE.Color(PALETTE_HEX.hotMagenta) },
    uCrtMagentaIntensity: { value: 0.62 },

    // Rare event controls
    uColorDrain: { value: 0.0 },      // 0 = full palette, 1 = stark woodblock monochrome
    uTimeFreeze: { value: 0.0 },      // 0 = normal, 1 = world frozen except flame
    uFlameFace: { value: 0.0 },       // 0 = pure curls, 1 = haunting face coheres in fire
    uFlameSurge: { value: 0.0 },      // Occasional surge in height and intensity
    uGlobalGlitch: { value: 0.0 },    // Subtle horizontal signal tear in post-processing

    // Subtle pointer interactions (world-space flame lean offset)
    uFlameLean: { value: new THREE.Vector3(0, 0, 0) },
  };
}
