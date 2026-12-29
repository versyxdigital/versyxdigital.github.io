precision highp float;

uniform float uFlameTime;
uniform float uSeed;
uniform float uBurnLevel;
uniform float uColorDrain;

varying vec2 vUv;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vViewDir;

const vec3 CARBON_BLACK   = vec3(0.0627, 0.0627, 0.0706);
const vec3 CHARCOAL       = vec3(0.1255, 0.1255, 0.1333);
const vec3 BONE_WHITE     = vec3(0.9098, 0.8941, 0.8627);
const vec3 AMBER          = vec3(0.9608, 0.6275, 0.0);
const vec3 HOT_MAGENTA    = vec3(0.9412, 0.0, 0.5686);
const vec3 PHOSPHOR_GREEN = vec3(0.0, 0.898, 0.5412);

float hash21(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float fbm2(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise2(p);
    p *= 2.05;
    a *= 0.5;
  }
  return v;
}

void main() {
  // Organic moving char-front eating down from top/outer edges of each code sheet
  float n = fbm2(vUv * vec2(4.2, 5.6) + vec2(uSeed * 3.1, -uFlameTime * 0.28));
  float edgeDist = min(min(vUv.x, 1.0 - vUv.x) * 2.2, 1.0 - vUv.y);
  float burnMetric = (1.0 - vUv.y) * 0.72 + edgeDist * 0.35 + (n - 0.5) * 0.42;

  float cutLine = uBurnLevel + sin(uFlameTime * 1.4 + uSeed) * 0.035;
  if (burnMetric < cutLine) discard;

  // Base bone-white manuscript sheet with subtle engraved shadow shading
  vec3 N = normalize(vWorldNormal);
  if (!gl_FrontFacing) N = -N;
  float shade = clamp(dot(N, normalize(vec3(0.3, 0.8, 0.5))) * 0.45 + 0.65, 0.35, 1.0);
  vec3 col = mix(CHARCOAL, BONE_WHITE, smoothstep(0.32, 0.85, shade));

  // Procedural printed lines of source code (indented blocks & glyphs)
  float rowId = floor(vUv.y * 28.0);
  float rowFrac = fract(vUv.y * 28.0);
  float indent = floor(hash21(vec2(rowId, uSeed)) * 3.5) * 0.11 + 0.08;
  float lineLen = 0.25 + hash21(vec2(rowId + 17.0, uSeed * 2.1)) * 0.58;
  float inLine = step(indent, vUv.x) * step(vUv.x, indent + lineLen);
  float glyphMask = step(0.28, rowFrac) * step(rowFrac, 0.72);
  float charGap = step(0.22, hash21(vec2(floor(vUv.x * 46.0), rowId + uSeed * 5.0)));
  float codeInk = inLine * glyphMask * charGap * step(0.16, hash21(vec2(rowId * 1.3, uSeed)));

  // Alternate between dark carbon ink and occasional phosphor-green syntax highlights
  vec3 inkCol = hash21(vec2(rowId, uSeed + 9.0)) > 0.72 ? PHOSPHOR_GREEN : CARBON_BLACK;
  col = mix(col, inkCol, codeInk * 0.86);

  // Subtle folded crease & woodblock margin rule
  float marginRule = 1.0 - smoothstep(0.005, 0.014, abs(vUv.x - 0.065));
  col = mix(col, HOT_MAGENTA, marginRule * 0.45);

  // Scorch & incandescent ember front right along the burning edge
  float dBurn = burnMetric - cutLine;
  float charZone    = 1.0 - smoothstep(0.0, 0.14, dBurn);
  float amberEmber  = 1.0 - smoothstep(0.015, 0.075, dBurn);
  float magentaEdge = 1.0 - smoothstep(0.0, 0.032, dBurn);

  col = mix(col, CARBON_BLACK, charZone * 0.92);
  col = mix(col, AMBER, amberEmber * (0.75 + 0.25 * sin(uFlameTime * 8.0 + n * 12.0)));
  col = mix(col, HOT_MAGENTA, magentaEdge * 0.95);

  // Crisp ink border on non-burnt paper edges
  float paperEdge = step(0.96, max(abs(vUv.x - 0.5) * 2.0, abs(vUv.y - 0.5) * 2.0));
  col = mix(col, CARBON_BLACK, paperEdge * step(0.08, dBurn) * 0.85);

  if (uColorDrain > 0.001) {
    float g = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(col, mix(CARBON_BLACK, BONE_WHITE, smoothstep(0.08, 0.82, g)), uColorDrain);
  }

  gl_FragColor = vec4(col, 1.0);
}
