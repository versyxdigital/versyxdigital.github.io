uniform float uThickness;

varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying float vViewDepth;

void main() {
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vec3 worldN = normalize(mat3(modelMatrix) * normal);

  // Subtle distance-compensated outline thickness so ink lines stay crisp at all zoom levels
  float dist = length(cameraPosition - worldPos.xyz);
  float scale = uThickness * clamp(dist * 0.095, 0.55, 1.75);

  worldPos.xyz += worldN * scale;
  vWorldPos = worldPos.xyz;
  vWorldNormal = worldN;

  vec4 mvPos = viewMatrix * worldPos;
  vViewDepth = -mvPos.z;
  gl_Position = projectionMatrix * mvPos;
}
