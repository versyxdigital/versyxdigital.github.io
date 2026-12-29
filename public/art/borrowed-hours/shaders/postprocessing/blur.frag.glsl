precision highp float;

uniform sampler2D tDiffuse;
uniform vec2 uDirection;
uniform vec2 uTexelSize;

varying vec2 vUv;

void main() {
  vec2 stepUv = uDirection * uTexelSize;
  vec3 sum = texture2D(tDiffuse, vUv).rgb * 0.227027;
  sum += texture2D(tDiffuse, vUv + stepUv * 1.384615).rgb * 0.316216;
  sum += texture2D(tDiffuse, vUv - stepUv * 1.384615).rgb * 0.316216;
  sum += texture2D(tDiffuse, vUv + stepUv * 3.230769).rgb * 0.070270;
  sum += texture2D(tDiffuse, vUv - stepUv * 3.230769).rgb * 0.070270;
  gl_FragColor = vec4(sum, 1.0);
}
