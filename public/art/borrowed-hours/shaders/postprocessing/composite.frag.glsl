precision highp float;

uniform sampler2D tScene;
uniform sampler2D tBloom;
uniform vec2 uResolution;
uniform float uTime;
uniform float uGlobalGlitch;
uniform float uColorDrain;
uniform float uReducedMotion;

varying vec2 vUv;

const vec3 CARBON_BLACK = vec3(0.0627, 0.0627, 0.0706);
const vec3 BONE_WHITE   = vec3(0.9098, 0.8941, 0.8627);

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

// 4x4 Bayer matrix for gentle ordered print dithering
float bayer4(vec2 pos) {
  int x = int(mod(pos.x, 4.0));
  int y = int(mod(pos.y, 4.0));
  int idx = y * 4 + x;
  if (idx == 0) return 0.0 / 16.0;
  if (idx == 1) return 8.0 / 16.0;
  if (idx == 2) return 2.0 / 16.0;
  if (idx == 3) return 10.0 / 16.0;
  if (idx == 4) return 12.0 / 16.0;
  if (idx == 5) return 4.0 / 16.0;
  if (idx == 6) return 14.0 / 16.0;
  if (idx == 7) return 6.0 / 16.0;
  if (idx == 8) return 3.0 / 16.0;
  if (idx == 9) return 11.0 / 16.0;
  if (idx == 10) return 1.0 / 16.0;
  if (idx == 11) return 9.0 / 16.0;
  if (idx == 12) return 15.0 / 16.0;
  if (idx == 13) return 7.0 / 16.0;
  if (idx == 14) return 13.0 / 16.0;
  return 5.0 / 16.0;
}

void main() {
  vec2 uv = vUv;
  vec2 texel = 1.0 / max(uResolution, vec2(1.0));

  // Occasional subtle horizontal signal displacement
  if (uGlobalGlitch > 0.001 && uReducedMotion < 0.5) {
    float band = floor(uv.y * 28.0);
    float rnd = hash12(vec2(band, floor(uTime * 18.0)));
    float shift = step(0.84, rnd) * (rnd - 0.92) * 0.14 * uGlobalGlitch;
    uv.x = clamp(uv.x + shift, 0.0, 1.0);
  }

  // Ultra-subtle risograph chromatic misregistration (stronger subtly near frame periphery)
  vec2 fromCenter = uv - 0.5;
  float distEdge = length(fromCenter);
  vec2 chromaOffset = (vec2(0.55, -0.35) + fromCenter * 1.15) * texel * (0.75 + uGlobalGlitch * 3.5);

  float r = texture2D(tScene, clamp(uv + chromaOffset, 0.0, 1.0)).r;
  float g = texture2D(tScene, uv).g;
  float b = texture2D(tScene, clamp(uv - chromaOffset, 0.0, 1.0)).b;
  vec3 sceneCol = vec3(r, g, b);

  // Subtle ink bleed from neighbouring pixels (very restrained so engraving stays tack-sharp)
  vec3 bleed = (
    texture2D(tScene, uv + vec2(texel.x, 0.0)).rgb +
    texture2D(tScene, uv - vec2(texel.x, 0.0)).rgb +
    texture2D(tScene, uv + vec2(0.0, texel.y)).rgb +
    texture2D(tScene, uv - vec2(0.0, texel.y)).rgb
  ) * 0.25;
  sceneCol = mix(sceneCol, max(sceneCol, bleed * 0.92), 0.12);

  // Restrained selective phosphor glow (adds luminous cohesion without washing out blacks)
  vec3 bloom = texture2D(tBloom, uv).rgb;
  vec3 col = sceneCol + bloom * 0.26;

  // Fine CRT scanline micro-texture (very delicate ~3.2% so linework stays crisp)
  float scan = 0.968 + 0.032 * sin(gl_FragCoord.y * 3.14159265 * 0.85);
  col *= scan;

  // Gentle ordered Bayer dithering in dark midtone transitions
  float dither = (bayer4(gl_FragCoord.xy) - 0.5) * (1.0 / 64.0);
  col += dither;

  // Subtle animated 35mm film grain (frozen when prefers-reduced-motion is active)
  float grainTime = uReducedMotion > 0.5 ? 1.0 : floor(uTime * 18.0);
  float grain = (hash12(gl_FragCoord.xy + vec2(grainTime * 13.7, grainTime * 7.3)) - 0.5) * 0.028;
  col += grain;

  // Peripheral darkening smoothly anchoring edges into Carbon Black (#101012)
  float vig = smoothstep(0.46, 0.96, distEdge * 1.15);
  col = mix(col, CARBON_BLACK, vig * 0.62);

  // Clamp floor softly to Carbon Black so blacks stay deep, ink-rich, never muddy grey
  col = max(col, CARBON_BLACK * 0.88);

  if (uColorDrain > 0.001) {
    float lum = dot(col, vec3(0.299, 0.587, 0.114));
    vec3 mono = mix(CARBON_BLACK, BONE_WHITE, smoothstep(0.06, 0.86, lum));
    col = mix(col, mono, uColorDrain);
  }

  gl_FragColor = vec4(col, 1.0);
}
