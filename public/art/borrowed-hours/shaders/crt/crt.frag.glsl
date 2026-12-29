precision highp float;

uniform sampler2D uMap;
uniform float uWorldTime;
uniform float uGlitch;        // 0..1 hover / occasional signal tear
uniform float uSignalLoss;    // 0..1 brief horizontal roll / dropout
uniform float uColorDrain;
uniform vec3 uTint;
uniform float uScanlineCount;

varying vec2 vUv;
varying vec3 vWorldNormal;
varying vec3 vViewDir;

const vec3 CARBON_BLACK = vec3(0.0627, 0.0627, 0.0706);
const vec3 BONE_WHITE   = vec3(0.9098, 0.8941, 0.8627);

float hash11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}

void main() {
  // Subtle CRT spherical barrel distortion
  vec2 centered = vUv * 2.0 - 1.0;
  float r2 = dot(centered, centered);
  vec2 uv = centered * (1.0 + 0.11 * r2) * 0.5 + 0.5;

  // Outside curved phosphor tube mask -> dark glass edge
  float maskX = smoothstep(0.0, 0.025, uv.x) * smoothstep(1.0, 0.975, uv.x);
  float maskY = smoothstep(0.0, 0.025, uv.y) * smoothstep(1.0, 0.975, uv.y);
  float tubeMask = maskX * maskY;

  // Occasional horizontal sync jitter or hover disturbance
  float tStep = floor(uWorldTime * 22.0);
  float rowNoise = hash11(floor(uv.y * 42.0) + tStep * 0.37);
  float tear = (uGlitch * 0.08 + uSignalLoss * 0.16) * step(0.72 - uGlitch * 0.35, rowNoise) * (rowNoise - 0.5) * 2.0;
  uv.x += tear;
  uv.y = fract(uv.y + uSignalLoss * sin(uWorldTime * 18.0) * 0.18);

  // Subtle phosphor RGB misregistration
  float chroma = 0.0022 + uGlitch * 0.0065;
  float r = texture2D(uMap, clamp(uv + vec2(chroma, 0.0), 0.0, 1.0)).r;
  float g = texture2D(uMap, clamp(uv, 0.0, 1.0)).g;
  float b = texture2D(uMap, clamp(uv - vec2(chroma, 0.0), 0.0, 1.0)).b;
  vec3 col = vec3(r, g, b);

  // Fine CRT scanlines + faint rolling refresh bar
  float scan = 0.86 + 0.14 * sin(uv.y * uScanlineCount * 3.14159265);
  float refreshBar = smoothstep(0.0, 0.08, abs(fract(uv.y - uWorldTime * 0.16) - 0.5));
  col *= scan * mix(1.12, 1.0, refreshBar);

  // Subtle CRT vertical phosphor grille
  float grille = 0.94 + 0.06 * sin(uv.x * 460.0);
  col *= grille;

  // Subtle screen flicker & dropout dimming
  float flicker = 0.96 + 0.04 * sin(uWorldTime * 37.0 + sin(uWorldTime * 7.3) * 4.0);
  col *= flicker * (1.0 - uSignalLoss * 0.55);

  // Subtle curved glass grazing reflection
  vec3 N = normalize(vWorldNormal);
  vec3 V = normalize(vViewDir);
  float fresnel = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.0);
  col += uTint * fresnel * 0.14;

  // Apply curved tube frame & dark bezel corner falloff
  col = mix(CARBON_BLACK, col, tubeMask);

  if (uColorDrain > 0.001) {
    float lum = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(col, mix(CARBON_BLACK, BONE_WHITE, smoothstep(0.06, 0.85, lum)), uColorDrain);
  }

  gl_FragColor = vec4(col, 1.0);
}
