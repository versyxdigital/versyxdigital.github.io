precision highp float;

varying vec3 vWorldPos;
varying vec3 vLocalPos;
varying vec3 vWorldNormal;
varying vec3 vLocalNormal;
varying vec3 vViewDir;
varying vec2 vUv;
varying float vViewDepth;

// Shared global uniforms
uniform float uTime;
uniform float uWorldTime;
uniform vec2 uResolution;
uniform vec3 uFlamePos;
uniform vec3 uFlameColor;
uniform vec3 uFlameSecondary;
uniform float uFlameIntensity;
uniform vec3 uLampPos;
uniform vec3 uLampDir;
uniform vec3 uLampColor;
uniform float uLampIntensity;
uniform vec3 uCrtGreenPos;
uniform vec3 uCrtGreenColor;
uniform float uCrtGreenIntensity;
uniform vec3 uCrtMagentaPos;
uniform vec3 uCrtMagentaColor;
uniform float uCrtMagentaIntensity;
uniform float uColorDrain;

// Per-material engraving controls
uniform vec3 uBaseInk;
uniform vec3 uShadowInk;
uniform vec3 uHighlightInk;
uniform vec3 uRimInk;
uniform float uHatchScale;
uniform float uHatchAngle;
uniform float uHatchMode; // 0.0 = UV form-following, 1.0 = object-space triplanar
uniform float uInkDensity;
uniform float uCrossWeight;
uniform float uRimStrength;
uniform float uCurvatureBoost;
uniform float uLightResponsiveness;
uniform float uEmissiveLift;

const vec3 CARBON_BLACK = vec3(0.0627, 0.0627, 0.0706); // #101012
const vec3 CHARCOAL     = vec3(0.1176, 0.1176, 0.1294); // #1E1E21
const vec3 BONE_WHITE   = vec3(0.9098, 0.8941, 0.8627); // #E8E4DC

float hash21(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

mat2 rot2(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}

// Form-following 2D engraving coordinate (UV or seamless triplanar object-space)
vec2 getEngravingCoord(vec3 localPos, vec3 localN, vec2 uv) {
  if (uHatchMode < 0.5) {
    return uv * uHatchScale;
  }
  vec3 an = abs(localN);
  vec2 p;
  if (an.y > an.x && an.y > an.z) {
    p = localPos.xz;
  } else if (an.x > an.z) {
    p = localPos.zy;
  } else {
    p = localPos.xy;
  }
  return p * uHatchScale;
}

// Fine copperplate / woodblock burin strokes with organic taper, tremor & ink break-up
float carvedStrokes(vec2 coord, float angle, float density, float maxWidth) {
  vec2 p = rot2(angle) * coord;
  // Subtle organic burin drift perpendicular to stroke
  float wobble = (noise2(vec2(p.x * 0.14, p.y * 0.10)) - 0.5) * 0.42;
  float strokeCoord = p.y + wobble;

  // Hand-carved stroke taper & subtle dry-ink interruptions along stroke length
  float along = noise2(vec2(p.x * 0.28, floor(strokeCoord) * 1.73));
  float taper = mix(0.58, 1.24, along);

  float cell = abs(fract(strokeCoord) - 0.5) * 2.0; // 0 = center of ink mark, 1 = gap
  float fw = max(fwidth(strokeCoord), 0.02);
  float targetWidth = clamp(density * maxWidth * taper, 0.0, 0.82);

  // Fade strokes cleanly instead of aliasing when very dense at far distance
  float aliasFade = 1.0 - smoothstep(0.45, 0.95, fw);
  float inkGap = smoothstep(0.08, 0.28, along + density * 0.55);
  float line = 1.0 - smoothstep(targetWidth - fw * 0.95, targetWidth + fw * 0.95, cell);
  return mix(density * maxWidth * 0.45, line * inkGap, aliasFade);
}

// Fine halftone stipple dots for subtle tonal transitions
float stippleDots(vec2 coord, float density) {
  vec2 grid = coord * 1.35;
  vec2 cell = fract(grid) - 0.5;
  vec2 id = floor(grid);
  float jitter = (hash21(id) - 0.5) * 0.22;
  float d = length(cell + vec2(jitter, -jitter));
  float r = clamp(density * 0.34, 0.0, 0.40);
  float fw = max(fwidth(d), 0.02);
  return 1.0 - smoothstep(r - fw, r + fw, d);
}

void main() {
  vec3 N = normalize(vWorldNormal);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(vViewDir);
  float NdotV = clamp(dot(N, V), 0.0, 1.0);
  float fresnel = pow(1.0 - NdotV, 2.55);

  // Curvature detection from screen-space normal derivatives (creases, folds, seams, bevels)
  float curvature = clamp(length(fwidth(N)) * 3.8, 0.0, 1.0);

  // --- MULTI-SOURCE STYLIZED ILLUMINATION ---
  // 1. Towering woodblock flame (warm amber + hot magenta bounce)
  vec3 toFlame = uFlamePos - vWorldPos;
  float flameDist = length(toFlame);
  vec3 Lflame = toFlame / max(flameDist, 0.001);
  float flameAtten = 1.0 / (1.0 + 0.22 * flameDist + 0.11 * flameDist * flameDist);
  float flameDiff = max(dot(N, Lflame), 0.0);
  float flameWrap = clamp(dot(N, Lflame) * 0.55 + 0.45, 0.0, 1.0);
  float flameAmt = (flameDiff * 0.85 + pow(flameWrap, 2.4) * 0.22) * flameAtten * uFlameIntensity;

  // 2. Anglepoise desk lamp (focused warm amber pool over desk clutter)
  vec3 toLamp = uLampPos - vWorldPos;
  float lampDist = length(toLamp);
  vec3 Llamp = toLamp / max(lampDist, 0.001);
  float spotAlign = dot(-Llamp, normalize(uLampDir));
  float lampCone = smoothstep(0.36, 0.84, spotAlign);
  float lampAtten = 1.0 / (1.0 + 0.25 * lampDist + 0.18 * lampDist * lampDist);
  float lampAmt = max(dot(N, Llamp), 0.0) * lampCone * lampAtten * uLampIntensity;

  // 3. CRT phosphor green bounce
  vec3 toCrtG = uCrtGreenPos - vWorldPos;
  float crtGDist = length(toCrtG);
  vec3 LcrtG = toCrtG / max(crtGDist, 0.001);
  float crtGAtten = 1.0 / (1.0 + 0.34 * crtGDist + 0.22 * crtGDist * crtGDist);
  float crtGAmt = (max(dot(N, LcrtG), 0.0) * 0.82 + 0.18) * crtGAtten * uCrtGreenIntensity;

  // 4. CRT hot magenta bounce
  vec3 toCrtM = uCrtMagentaPos - vWorldPos;
  float crtMDist = length(toCrtM);
  vec3 LcrtM = toCrtM / max(crtMDist, 0.001);
  float crtMAtten = 1.0 / (1.0 + 0.38 * crtMDist + 0.25 * crtMDist * crtMDist);
  float crtMAmt = (max(dot(N, LcrtM), 0.0) * 0.85 + 0.15) * crtMAtten * uCrtMagentaIntensity;

  // 5. Restrained cool architectural studio key (gives figure silhouette sculptural clarity while keeping deep shadows black)
  vec3 Lcool = normalize(vec3(0.48, 0.68, 0.62));
  float coolAmt = max(dot(N, Lcool), 0.0) * 0.38 + max(N.y, 0.0) * 0.10;

  float rawLum = flameAmt * 0.84 + lampAmt * 0.88 + crtGAmt * 0.52 + crtMAmt * 0.48 + coolAmt + uEmissiveLift;
  float lum = clamp(rawLum * uInkDensity, 0.0, 1.35);

  // Quantized woodblock tonal bands with gentle form preservation
  float qLum = mix(lum, floor(lum * 5.0 + 0.25) / 5.0, 0.46);

  // --- FINE FORM-FOLLOWING COPPERPLATE ENGRAVING ---
  vec2 coord = getEngravingCoord(vLocalPos, vLocalNormal, vUv);
  vec2 regShift = vec2(0.14, -0.09); // Tactile risograph colour plate offset

  // Band 1: Primary directional fine engraved strokes (leaves generous Carbon Black negative space!)
  float primaryDensity = smoothstep(0.22, 0.92, qLum) * 0.82 + curvature * 0.15 * uCurvatureBoost;
  float primaryStroke = carvedStrokes(coord, uHatchAngle, primaryDensity, 0.58);

  // Band 2: Expressive cross-hatching in deep-to-mid tonal transition (reveals 3D volume)
  float crossBand = smoothstep(0.16, 0.42, lum) * (1.0 - smoothstep(0.60, 0.86, lum));
  float crossStroke = carvedStrokes(coord * 1.12 + regShift, uHatchAngle + 1.06, crossBand * 0.68 * uCrossWeight, 0.46);

  // Band 3: Crisp highlight gouges in strongly lit ridges
  float hiBand = smoothstep(0.64, 1.02, lum);
  float hiStroke = carvedStrokes(coord * 1.20 - regShift, uHatchAngle + 0.06, hiBand * 0.88, 0.66);

  // Band 4: Delicate stipple halftone along shadow-to-midtone terminator
  float stippleBand = smoothstep(0.14, 0.30, lum) * (1.0 - smoothstep(0.32, 0.54, lum));
  float stipple = stippleDots(coord, stippleBand * 0.75) * 0.58;

  // --- HIGH-CONTRAST RESTRICTED PALETTE COMPOSITION ---
  // Pure Carbon Black dominates deep shadows and gaps between engraved strokes
  vec3 col = CARBON_BLACK;

  // Subtle dark charcoal-violet under-tone only on mid-lit surfaces so silhouettes don't vanish
  float baseToneLift = smoothstep(0.24, 0.58, lum) * 0.16;
  col = mix(col, mix(CHARCOAL, uShadowInk, 0.42), baseToneLift);

  // Calculate light-tinted highlight colour from nearby Flame / Lamp / CRT
  vec3 flameTint = mix(uFlameSecondary, uFlameColor, smoothstep(0.16, 0.62, flameAmt));
  float totalColorLight = flameAmt + lampAmt + crtGAmt + crtMAmt + 0.001;
  vec3 weightedLight = (
    flameTint * flameAmt * 1.55 +
    uLampColor * lampAmt * 1.30 +
    uCrtGreenColor * crtGAmt * 1.15 +
    uCrtMagentaColor * crtMAmt * 1.25
  ) / totalColorLight;
  float lightInfluence = clamp(totalColorLight * 0.88, 0.0, 1.0) * uLightResponsiveness;

  // Deep shadow cross-hatching & stipple in Violet / Shadow Ink
  col = mix(col, uShadowInk, clamp(stipple * 0.68 + crossStroke * 0.62, 0.0, 0.88));

  // Midtone primary form-following engraved ink strokes
  vec3 midInk = mix(uShadowInk, uBaseInk, smoothstep(0.22, 0.56, lum));
  midInk = mix(midInk, weightedLight, clamp(lightInfluence * 0.46, 0.0, 0.72));
  col = mix(col, midInk, primaryStroke * smoothstep(0.16, 0.34, lum));

  // Lit highlight gouge strokes (Amber, Magenta, Phosphor Green, or Bone White)
  vec3 peakInk = mix(uHighlightInk, weightedLight, clamp(lightInfluence * 0.82, 0.0, 0.90));
  if (flameAmt > 0.50) {
    peakInk = mix(peakInk, BONE_WHITE, smoothstep(0.68, 1.18, flameAmt) * 0.42);
  }
  col = mix(col, peakInk, hiStroke * smoothstep(0.56, 0.92, lum));

  // Curvature-sensitive crease / seam / cloth-fold accent
  float foldAccent = smoothstep(0.32, 0.80, curvature) * uCurvatureBoost * smoothstep(0.12, 0.46, lum);
  col = mix(col, mix(uBaseInk, peakInk, 0.5), foldAccent * 0.48);

  // Sharp Fresnel silhouette rim accent (carved edge highlight facing light sources)
  float rimMask = smoothstep(0.42, 0.86, fresnel) * uRimStrength;
  vec3 rimColor = mix(uRimInk, weightedLight, clamp(lightInfluence * 0.74, 0.0, 0.88));
  float rimBreak = 0.68 + 0.32 * noise2(coord * 0.25);
  col = mix(col, rimColor, rimMask * rimBreak * clamp(0.28 + lum * 0.85, 0.0, 1.0));

  // Subtle print tooth grain on inked marks
  float tooth = (hash21(floor(gl_FragCoord.xy * 0.5)) - 0.5) * 0.022;
  col += tooth * step(0.08, dot(col, vec3(0.333)));

  // Seamless depth fade into the infinite charcoal-black void
  float voidFade = smoothstep(14.5, 22.0, vViewDepth);
  float abyssFade = smoothstep(-0.20, -1.55, vWorldPos.y);
  col = mix(col, CARBON_BLACK, max(voidFade, abyssFade * 0.88));

  // Rare Event: monochrome woodblock colour drain
  if (uColorDrain > 0.001) {
    float g = dot(col, vec3(0.299, 0.587, 0.114));
    vec3 mono = mix(CARBON_BLACK, BONE_WHITE, smoothstep(0.06, 0.80, g));
    col = mix(col, mono, uColorDrain);
  }

  gl_FragColor = vec4(col, 1.0);
}
