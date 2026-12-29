uniform float uFlameTime;
uniform float uSeed;
uniform vec3 uFlameLean;

varying vec2 vUv;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vViewDir;

void main() {
  vUv = uv;
  vec3 p = position;

  // Delicate upward thermal flutter near outer burning tips of paper strips
  float tip = smoothstep(0.15, 1.0, uv.y);
  float flutter = sin(uFlameTime * 2.8 + uSeed * 4.3 + uv.y * 5.0) * 0.022
                + cos(uFlameTime * 4.6 + uSeed * 2.1 + uv.x * 6.0) * 0.011;
  p += normal * flutter * tip;
  p.xz += uFlameLean.xz * tip * 0.25;

  vec4 wp = modelMatrix * vec4(p, 1.0);
  vWorldPos = wp.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  vViewDir = normalize(cameraPosition - wp.xyz);

  gl_Position = projectionMatrix * viewMatrix * wp;
}
