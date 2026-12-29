precision highp float;

uniform float uFlameTime;
uniform float uFlameSurge;
uniform float uFlameFace;
uniform float uColorDrain;
uniform float uSeed;
uniform float uLayerType; // 0 = sculpted open-carved core spire, 1 = curling woodblock flame tongues, 2 = white-hot inner core

varying vec2 vUv;
varying vec3 vLocalPos;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vViewDir;
varying float vHeight;

const vec3 CARBON_BLACK = vec3(0.0627, 0.0627, 0.0706); // #101012
const vec3 DEEP_CRIMSON = vec3(0.42, 0.015, 0.18);      // Deep woodblock crimson
const vec3 DEEP_VIOLET  = vec3(0.2863, 0.0627, 0.3725); // #49105F
const vec3 HOT_MAGENTA  = vec3(0.9412, 0.0, 0.5686);    // #F00091
const vec3 AMBER        = vec3(0.9608, 0.6275, 0.0);    // #F5A000
const vec3 BONE_WHITE   = vec3(0.9098, 0.8941, 0.8627); // #E8E4DC

float hash31(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

float noise3(vec3 x) {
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

float fbm(vec3 p) {
  float v = 0.0;
  float a = 0.52;
  mat3 m = mat3(
     0.80,  0.60,  0.00,
    -0.60,  0.80,  0.00,
     0.00,  0.00,  1.00
  );
  for (int i = 0; i < 4; i++) {
    v += a * noise3(p);
    p = m * p * 2.02 + vec3(1.7, 3.1, 2.3);
    a *= 0.48;
  }
  return v;
}

// Rare Event: Crisp, haunting woodblock spectral face carved strictly inside the upper-center flame core
vec2 ghostFaceFeatures(vec2 p, float warp) {
  vec2 q = p + vec2(warp * 0.035, -warp * 0.025);

  // Clean oval face silhouette glow zone (x = highlight mask, y = dark carved ink lines)
  float oval = length(vec2(q.x * 1.45, (q.y - 0.02) * 1.05));
  float faceHalo = 1.0 - smoothstep(0.30, 0.48, oval);
  float jawOutline = (1.0 - smoothstep(0.014, 0.042, abs(oval - 0.43))) * smoothstep(0.18, -0.35, q.y);

  // Two deep hollowed melancholic eyes
  vec2 le = (q - vec2(-0.135, 0.085)) * vec2(1.4, 2.55);
  vec2 re = (q - vec2( 0.135, 0.085)) * vec2(1.4, 2.55);
  float eyes = max(1.0 - smoothstep(0.055, 0.115, length(le)), 1.0 - smoothstep(0.055, 0.115, length(re)));

  // Delicate sorrowful brow arches
  float lb = (1.0 - smoothstep(0.010, 0.028, abs(q.y - (0.165 - 0.55 * pow(q.x + 0.135, 2.0))))) * step(abs(q.x + 0.135), 0.105);
  float rb = (1.0 - smoothstep(0.010, 0.028, abs(q.y - (0.165 - 0.55 * pow(q.x - 0.135, 2.0))))) * step(abs(q.x - 0.135), 0.105);

  // Slender nose bridge & tip shadow
  float nose = (1.0 - smoothstep(0.010, 0.026, abs(q.x))) * smoothstep(-0.085, 0.075, q.y) * (1.0 - smoothstep(0.075, 0.145, q.y));

  // Quiet parted mouth
  vec2 mp = (q - vec2(0.0, -0.175)) * vec2(1.05, 3.0);
  float mouth = 1.0 - smoothstep(0.048, 0.105, length(mp));

  float ink = clamp(eyes * 1.15 + mouth * 0.95 + max(lb, rb) * 0.72 + nose * 0.55 + jawOutline * 0.65, 0.0, 1.0);
  return vec2(faceHalo, ink);
}

void main() {
  vec3 N = normalize(vWorldNormal);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(vViewDir);
  float NdotV = clamp(dot(N, V), 0.0, 1.0);
  float fresnel = pow(1.0 - NdotV, 1.9);

  float t = uFlameTime;

  // Multi-octave rising domain-warped noise field (carves sinuous splitting tongues & curling eddies)
  vec3 p = vLocalPos * vec3(2.8, 1.65, 2.8) + vec3(uSeed * 2.1, -t * 1.75, uSeed * 1.5);
  vec3 q = vec3(
    fbm(p),
    fbm(p + vec3(4.7, 1.9, 2.3)),
    fbm(p + vec3(1.4, 7.6, 3.8))
  );
  float field = fbm(p + 2.25 * q + vec3(0.0, -t * 0.65, 0.0));

  // Compute signed distance to sculpted flame tongue silhouette edge!
  // Positive = inside carved fire; negative = discarded void (opens dramatic black negative space between curls!)
  float edgeMetric;
  float ribbonCenter = 1.0 - abs(vUv.x - 0.5) * 2.0; // 1 at spine of flame tongue, 0 at edges

  if (uLayerType < 0.5) {
    // Central sculpted core spire: dramatically carved negative-space licks opening above mid-height
    float tipCarve = smoothstep(0.18, 0.98, vHeight) * 0.64;
    edgeMetric = field * 1.08 + (1.0 - vHeight) * 0.34 - tipCarve + uFlameSurge * 0.09 - 0.36;
  } else if (uLayerType < 1.5) {
    // Sculpted curling woodblock flame tongues & splitting tendrils!
    // Taper to razor-sharp hooked tips with swirling flame notches carved into the sides
    float taper = pow(max(0.001, 1.0 - pow(vHeight, 1.35)), 0.55);
    float notch = (field - 0.48) * 0.72;
    edgeMetric = ribbonCenter * taper + notch - 0.24 - vHeight * 0.14;
  } else {
    // Incandescent inner core flames
    float taper = 1.0 - smoothstep(0.45, 0.98, vHeight) * 0.78;
    edgeMetric = ribbonCenter * taper + (field - 0.45) * 0.55 - 0.22;
  }

  if (edgeMetric < 0.0) discard;

  // --- DELIBERATE PSYCHEDELIC WOODBLOCK COLOUR STRATA ---
  // Balanced incandescent fire: ~50% blazing Amber (#F5A000), ~38% Hot Magenta/Crimson (#F00091), ~12% Bone White core!
  float heat =
    edgeMetric * 1.24 +
    (1.0 - vHeight) * 0.50 +
    (field - 0.42) * 0.55 +
    uFlameSurge * 0.20;

  if (uLayerType > 1.5) heat += 0.42; // Inner core glows white-hot & blazing amber
  if (uLayerType > 0.5 && uLayerType < 1.5) {
    // Rich alternating amber-gold and hot-magenta woodblock tongues
    float tendrilBias = fract(uSeed * 0.37) > 0.56 ? -0.14 : 0.14;
    heat += tendrilBias;
  }

  // Crisp woodblock colour bands (Deep Crimson -> Hot Magenta -> Blazing Amber -> Bone White)
  vec3 col = DEEP_CRIMSON;
  col = mix(col, HOT_MAGENTA, smoothstep(0.20, 0.32, heat));
  col = mix(col, AMBER,       smoothstep(0.46, 0.58, heat));
  col = mix(col, BONE_WHITE,  smoothstep(0.92, 1.06, heat));

  // Crisp electric magenta secondary rim curling along outer folds
  float magFold = smoothstep(0.50, 0.82, fresnel) * smoothstep(0.16, 0.90, vHeight);
  col = mix(col, HOT_MAGENTA, magFold * 0.52);

  // --- HAND-CARVED JAPANESE WOODBLOCK BLACK KEYBLOCK LINEWORK ---
  // 1) Bold carbon-black ink outline automatically tracing EVERY carved flame tongue boundary!
  float edgeFw = max(fwidth(edgeMetric), 0.014);
  float borderInk = 1.0 - smoothstep(0.032, 0.032 + edgeFw * 1.35, edgeMetric);

  // 2) Flowing directional woodblock interior ridges sweeping UP along each curling tongue!
  // Uses ribbon-aligned coordinate warped smoothly by flowing noise so strokes read like hand-carved fire!
  float flowCoord = (uLayerType > 0.5 ? vUv.x * 7.5 : vUv.x * 16.0) + (q.x - 0.5) * 2.8 + sin(vHeight * 6.5 - t * 2.2) * 0.65;
  float stripe = abs(fract(flowCoord) - 0.5) * 2.0;
  float stripeFw = max(fwidth(flowCoord), 0.035);
  // Thicker expressive woodblock black gouges along outer crimson/magenta curls, thinner near bone-white core
  float lineWidth = mix(0.24, 0.07, smoothstep(0.45, 0.95, heat));
  float interiorVeins = (1.0 - smoothstep(lineWidth - stripeFw * 0.9, lineWidth + stripeFw * 0.9, stripe))
                      * smoothstep(0.04, 0.24, edgeMetric)
                      * (1.0 - smoothstep(0.92, 1.10, heat));

  // 3) Secondary curling eddy ink rings along intense colour strata boundaries
  float strataRing = (1.0 - smoothstep(0.012, 0.034, abs(heat - 0.58))) * 0.85;
  float grazingKeyline = smoothstep(0.76, 0.92, fresnel) * 0.82;

  float keyblock = clamp(max(max(borderInk, interiorVeins * 0.92), max(strataRing, grazingKeyline)), 0.0, 1.0);
  col = mix(col, CARBON_BLACK, keyblock);

  // --- RARE EVENT: HAUNTING WOODBLOCK FACE COHERING IN THE CORE ---
  if (uFlameFace > 0.005 && uLayerType < 0.5) {
    vec2 faceUv = vec2((vUv.x - 0.5) * 2.4, (vHeight - 0.44) * 2.2);
    float frontMask = smoothstep(0.22, 0.68, NdotV);
    vec2 ff = ghostFaceFeatures(faceUv, q.x - 0.5) * frontMask * uFlameFace;
    // Illuminate face plane to crisp bone-white/amber mask, then carve dark ink features sharply
    col = mix(col, mix(AMBER, BONE_WHITE, 0.72), ff.x * 0.78);
    col = mix(col, CARBON_BLACK, clamp(ff.y * 0.98, 0.0, 1.0));
  }

  if (uColorDrain > 0.001) {
    float g = dot(col, vec3(0.299, 0.587, 0.114));
    vec3 mono = mix(CARBON_BLACK, BONE_WHITE, smoothstep(0.06, 0.78, g));
    col = mix(col, mono, uColorDrain * 0.92);
  }

  gl_FragColor = vec4(col, 1.0);
}
