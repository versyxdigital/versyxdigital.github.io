uniform float uFlameTime;
uniform float uFlameSurge;
uniform vec3 uFlameLean;
uniform float uSeed;
uniform float uLayerType; // 0 = central sculpted core spire, 1 = sweeping curling woodblock ribbons, 2 = inner white-hot tongues

varying vec2 vUv;
varying vec3 vLocalPos;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vViewDir;
varying float vHeight;

float hash31(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

float vnoise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(
      mix(hash31(i + vec3(0, 0, 0)), hash31(i + vec3(1, 0, 0)), f.x),
      mix(hash31(i + vec3(0, 1, 0)), hash31(i + vec3(1, 1, 0)), f.x),
      f.y
    ),
    mix(
      mix(hash31(i + vec3(0, 0, 1)), hash31(i + vec3(1, 0, 1)), f.x),
      mix(hash31(i + vec3(0, 1, 1)), hash31(i + vec3(1, 1, 1)), f.x),
      f.y
    ),
    f.z
  );
}

void main() {
  vUv = uv;
  float h = clamp(uv.y, 0.0, 1.0);
  vHeight = h;

  float t = uFlameTime;
  vec3 p = position;

  // Vertical breathing stretch before collapsing inward
  float stretch = sin(t * 0.92 + uSeed * 1.3) * 0.095 + sin(t * 2.05 + uSeed * 2.1) * 0.045;
  p.y *= 1.0 + (stretch + uFlameSurge * 0.28) * pow(h, 0.78);

  // Expressive Japanese woodblock S-curve whipping & curl-over
  float wavePhase = h * 5.2 - t * 2.1 + uSeed * 2.7;
  float whipPhase = h * 9.0 - t * 3.4 - uSeed * 1.9;
  float amp = pow(h, 1.28) * (uLayerType > 0.5 && uLayerType < 1.5 ? 0.19 : 0.12);

  float curlX = sin(wavePhase) * amp + cos(whipPhase) * amp * 0.36;
  float curlZ = cos(wavePhase * 0.85 + 0.9) * amp + sin(whipPhase * 1.15) * amp * 0.34;

  // Subtle ribbon flutter along normal so tongues fold & twist over each other organically
  vec3 sampleP = p * 2.4 + vec3(uSeed * 2.7, -t * 1.95, uSeed * 1.4);
  float n = (vnoise(sampleP) - 0.5) * 0.65 + (vnoise(sampleP * 2.2 - vec3(0, t * 2.4, 0)) - 0.5) * 0.35;
  p += normal * n * smoothstep(0.05, 0.45, h) * 0.11;

  // Periodic inward pinch near the collapsing crest
  float collapse = 1.0 - smoothstep(0.55, 1.0, h) * (0.18 + 0.16 * sin(t * 1.45 + uSeed));
  p.xz *= collapse;

  // Apply curl & interactive cursor lean
  p.x += curlX + uFlameLean.x * pow(h, 1.38);
  p.z += curlZ + uFlameLean.z * pow(h, 1.38);
  p.y += uFlameLean.y * pow(h, 1.1) * 0.30;

  vLocalPos = p;
  vec4 wp = modelMatrix * vec4(p, 1.0);
  vWorldPos = wp.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  vViewDir = normalize(cameraPosition - wp.xyz);

  gl_Position = projectionMatrix * viewMatrix * wp;
}
