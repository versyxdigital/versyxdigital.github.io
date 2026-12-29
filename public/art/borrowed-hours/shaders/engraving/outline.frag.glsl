precision highp float;

varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying float vViewDepth;

uniform vec3 uOutlineColor;
uniform vec3 uLitOutlineColor;
uniform float uLightTint;
uniform vec3 uFlamePos;
uniform float uFlameIntensity;
uniform vec3 uCrtGreenPos;
uniform float uCrtGreenIntensity;
uniform float uColorDrain;

const vec3 CARBON_BLACK = vec3(0.0627, 0.0627, 0.0706);
const vec3 BONE_WHITE   = vec3(0.9098, 0.8941, 0.8627);
const vec3 AMBER        = vec3(0.9608, 0.6275, 0.0);
const vec3 PHOSPHOR     = vec3(0.0, 0.898, 0.5412);

void main() {
  vec3 N = normalize(vWorldNormal);

  // Selectively tint silhouette edges facing the flame or glowing CRTs
  vec3 toFlame = uFlamePos - vWorldPos;
  float fDist = length(toFlame);
  float fLit = clamp(dot(N, toFlame / max(fDist, 0.001)) * 0.5 + 0.5, 0.0, 1.0)
             * (1.0 / (1.0 + 0.25 * fDist * fDist)) * uFlameIntensity;

  vec3 toCrt = uCrtGreenPos - vWorldPos;
  float cDist = length(toCrt);
  float cLit = clamp(dot(N, toCrt / max(cDist, 0.001)) * 0.5 + 0.5, 0.0, 1.0)
             * (1.0 / (1.0 + 0.30 * cDist * cDist)) * uCrtGreenIntensity;

  vec3 col = uOutlineColor;
  col = mix(col, uLitOutlineColor, clamp((fLit * 0.85 + cLit * 0.65) * uLightTint, 0.0, 1.0));
  col = mix(col, AMBER, smoothstep(0.45, 1.15, fLit) * uLightTint * 0.72);
  col = mix(col, PHOSPHOR, smoothstep(0.45, 1.05, cLit) * uLightTint * 0.45);

  float abyssFade = smoothstep(-0.25, -1.65, vWorldPos.y);
  col = mix(col, CARBON_BLACK, abyssFade * 0.9);

  if (uColorDrain > 0.001) {
    float g = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(col, mix(CARBON_BLACK, BONE_WHITE, smoothstep(0.05, 0.8, g)), uColorDrain);
  }

  gl_FragColor = vec4(col, 1.0);
}
