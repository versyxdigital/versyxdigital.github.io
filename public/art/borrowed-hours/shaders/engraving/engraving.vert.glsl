varying vec3 vWorldPos;
varying vec3 vLocalPos;
varying vec3 vWorldNormal;
varying vec3 vLocalNormal;
varying vec3 vViewDir;
varying vec2 vUv;
varying float vViewDepth;

void main() {
  vUv = uv;
  vLocalPos = position;
  vLocalNormal = normalize(normal);

  vec4 localPos = vec4(position, 1.0);
  vec3 transformedNormal = normal;

  #ifdef USE_INSTANCING
    localPos = instanceMatrix * localPos;
    transformedNormal = mat3(instanceMatrix) * transformedNormal;
  #endif

  vec4 worldPosition = modelMatrix * localPos;
  vWorldPos = worldPosition.xyz;

  mat3 normalMat = mat3(modelMatrix);
  vWorldNormal = normalize(normalMat * transformedNormal);

  vec4 mvPosition = viewMatrix * worldPosition;
  vViewDepth = -mvPosition.z;
  vViewDir = normalize(cameraPosition - worldPosition.xyz);

  gl_Position = projectionMatrix * mvPosition;
}
