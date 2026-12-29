precision highp float;

uniform sampler2D tDiffuse;
varying vec2 vUv;

void main() {
  vec3 col = texture2D(tDiffuse, vUv).rgb;
  // Selective extraction: only high-energy flame, phosphor green, magenta & amber emissives glow
  float lum = max(col.r, max(col.g, col.b));
  float sat = lum - min(col.r, min(col.g, col.b));
  float energy = lum * 0.72 + sat * 0.42;
  float mask = smoothstep(0.68, 1.08, energy);
  gl_FragColor = vec4(col * mask, 1.0);
}
