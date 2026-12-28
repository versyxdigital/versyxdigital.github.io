import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { HERO_VOXELS, SATELLITE_VOXELS, layerOffsetY, type Voxel } from './heroCubeData';

export interface CubeInteractionRef {
  hovered: boolean;
  expanded: boolean;
  pointerX: number;
  pointerY: number;
}

const PITCH = 0.88;
const CUBE_SIZE = 0.78;
const LAYER_KEYS = [-2, -1, 0, 1, 2] as const;

function createGlowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
    grad.addColorStop(0.26, 'rgba(242, 242, 242, 0.42)');
    grad.addColorStop(0.58, 'rgba(220, 220, 220, 0.08)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function FloorGrid() {
  const { lineGeo, pointGeo } = useMemo(() => {
    const positions: number[] = [];
    const pts: number[] = [];
    const y = -2.95;
    const extent = 5;
    const step = PITCH;

    for (let i = -extent; i <= extent; i++) {
      const c = i * step;
      positions.push(c, y, -extent * step, c, y, extent * step);
      positions.push(-extent * step, y, c, extent * step, y, c);
      for (let j = -extent; j <= extent; j++) {
        if (Math.hypot(i, j) <= 4.9) {
          pts.push(i * step, y + 0.01, j * step);
        }
      }
    }

    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return { lineGeo: lg, pointGeo: pg };
  }, []);

  useEffect(() => {
    return () => {
      lineGeo.dispose();
      pointGeo.dispose();
    };
  }, [lineGeo, pointGeo]);

  return (
    <group>
      <lineSegments geometry={lineGeo}>
        <lineBasicMaterial color="#2a2a2a" transparent opacity={0.48} />
      </lineSegments>
      <points geometry={pointGeo}>
        <pointsMaterial color="#d8d8d8" size={0.075} sizeAttenuation transparent opacity={0.65} />
      </points>
    </group>
  );
}

interface VoxelLayerProps {
  layerY: number;
  voxels: readonly Voxel[];
  boxGeo: THREE.BoxGeometry;
  edgeGeo: THREE.EdgesGeometry;
  darkMaterials: readonly THREE.MeshStandardMaterial[];
  coreMaterial: THREE.MeshBasicMaterial;
  accentMaterial: THREE.MeshStandardMaterial;
  darkEdgeMaterial: THREE.LineBasicMaterial;
  brightEdgeMaterial: THREE.LineBasicMaterial;
  groupRef: (el: THREE.Group | null) => void;
}

function VoxelLayer({
  layerY,
  voxels,
  boxGeo,
  edgeGeo,
  darkMaterials,
  coreMaterial,
  accentMaterial,
  darkEdgeMaterial,
  brightEdgeMaterial,
  groupRef,
}: VoxelLayerProps) {
  return (
    <group ref={groupRef} position={[0, layerY * PITCH, 0]}>
      {voxels.map((v) => {
        const mat =
          v.kind === 'core'
            ? coreMaterial
            : v.kind === 'accent'
              ? accentMaterial
              : darkMaterials[Math.min(darkMaterials.length - 1, Math.floor(v.tone * darkMaterials.length))]!;
        const edgeMat = v.kind === 'dark' ? darkEdgeMaterial : brightEdgeMaterial;
        return (
          <group
            key={`${v.x},${v.y},${v.z}`}
            position={[v.x * PITCH, ((v.scaleY - 1) * CUBE_SIZE) / 2, v.z * PITCH]}
            scale={[1, v.scaleY, 1]}
          >
            <mesh geometry={boxGeo} material={mat} />
            <lineSegments geometry={edgeGeo} material={edgeMat} />
          </group>
        );
      })}
    </group>
  );
}

function CubeSculpture({
  interaction,
  reducedMotion,
  onReady,
}: {
  interaction: MutableRefObject<CubeInteractionRef>;
  reducedMotion: boolean;
  onReady: () => void;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const layerRefs = useRef<(THREE.Group | null)[]>([]);
  const satGroupRef = useRef<THREE.Group>(null);
  const coreLightRef = useRef<THREE.PointLight>(null);
  const pointerLightRef = useRef<THREE.PointLight>(null);
  const glowSpriteRef = useRef<THREE.Sprite>(null);
  const expandRef = useRef(0);
  const clockRef = useRef(0);
  const readyFiredRef = useRef(false);
  const invalidate = useThree((s) => s.invalidate);

  const resources = useMemo(() => {
    const boxGeo = new THREE.BoxGeometry(CUBE_SIZE, CUBE_SIZE, CUBE_SIZE);
    const edgeGeo = new THREE.EdgesGeometry(boxGeo, 24);
    const satGeo = new THREE.BoxGeometry(1, 1, 1);
    const satEdgeGeo = new THREE.EdgesGeometry(satGeo, 24);

    const darkMaterials = [0x1a1a1a, 0x202020, 0x262626, 0x2d2d2d].map(
      (hex) =>
        new THREE.MeshStandardMaterial({
          color: hex,
          roughness: 0.42,
          metalness: 0.24,
        }),
    );

    const coreMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      toneMapped: false,
    });

    const accentMaterial = new THREE.MeshStandardMaterial({
      color: 0xf4f4f4,
      emissive: 0xffffff,
      emissiveIntensity: 0.52,
      roughness: 0.24,
      metalness: 0.08,
    });

    const darkEdgeMaterial = new THREE.LineBasicMaterial({
      color: 0x626262,
      transparent: true,
      opacity: 0.56,
    });

    const brightEdgeMaterial = new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.85,
    });

    const glowTex = createGlowTexture();

    return {
      boxGeo,
      edgeGeo,
      satGeo,
      satEdgeGeo,
      darkMaterials,
      coreMaterial,
      accentMaterial,
      darkEdgeMaterial,
      brightEdgeMaterial,
      glowTex,
    };
  }, []);

  const voxelsByLayer = useMemo(
    () => LAYER_KEYS.map((layerY) => HERO_VOXELS.filter((v) => v.y === layerY)),
    [],
  );

  useEffect(() => {
    return () => {
      resources.boxGeo.dispose();
      resources.edgeGeo.dispose();
      resources.satGeo.dispose();
      resources.satEdgeGeo.dispose();
      for (const m of resources.darkMaterials) m.dispose();
      resources.coreMaterial.dispose();
      resources.accentMaterial.dispose();
      resources.darkEdgeMaterial.dispose();
      resources.brightEdgeMaterial.dispose();
      resources.glowTex.dispose();
    };
  }, [resources]);

  // Trigger a single frame render whenever reducedMotion mode mounts.
  useEffect(() => {
    invalidate();
  }, [invalidate, reducedMotion]);

  useFrame((_, rawDelta) => {
    if (!readyFiredRef.current) {
      readyFiredRef.current = true;
      onReady();
    }

    const dt = Math.min(rawDelta, 0.05);
    const state = interaction.current;
    const targetExpand = state.hovered || state.expanded ? 1 : 0;

    if (reducedMotion) {
      expandRef.current = targetExpand;
    } else {
      clockRef.current += dt;
      const damp = 1 - Math.exp(-dt * 6.5);
      expandRef.current += (targetExpand - expandRef.current) * damp;
    }

    const t = clockRef.current;
    const expand = expandRef.current;

    // Separate the five horizontal layers smoothly on hover / tap.
    for (let i = 0; i < LAYER_KEYS.length; i++) {
      const grp = layerRefs.current[i];
      if (!grp) continue;
      const layerY = LAYER_KEYS[i]!;
      const restY = layerY * PITCH;
      const sep = layerOffsetY(layerY, expand);
      const breathe = reducedMotion ? 0 : Math.sin(t * 1.15 + i * 0.55) * 0.022;
      grp.position.y = restY + sep + breathe;
    }

    // Subtle damped rotational response to pointer movement around isometric pose.
    if (rootRef.current) {
      const baseRotY = reducedMotion ? 0 : Math.sin(t * 0.35) * 0.045;
      const targetRotY = baseRotY + state.pointerX * 0.22;
      const targetRotX = state.pointerY * 0.12;
      const rotDamp = reducedMotion ? 1 : 1 - Math.exp(-dt * 5.2);
      rootRef.current.rotation.y += (targetRotY - rootRef.current.rotation.y) * rotDamp;
      rootRef.current.rotation.x += (targetRotX - rootRef.current.rotation.x) * rotDamp;
      rootRef.current.position.y = reducedMotion ? 0.1 : 0.1 + Math.sin(t * 0.85) * 0.07;
    }

    // Satellites drift subtly outward as the layers open.
    if (satGroupRef.current) {
      const satScale = 1 + expand * 0.08;
      satGroupRef.current.scale.setScalar(satScale);
      satGroupRef.current.rotation.y = reducedMotion ? 0 : t * 0.08;
    }

    // Internal core light intensifies when layers open to illuminate inner undersides.
    if (coreLightRef.current) {
      const pulse = reducedMotion ? 0 : Math.sin(t * 1.6) * 1.8;
      coreLightRef.current.intensity = 24 + expand * 28 + pulse;
      coreLightRef.current.position.y = -PITCH + layerOffsetY(-1, expand);
    }

    if (glowSpriteRef.current) {
      const glowSize = 6.8 + expand * 1.8;
      glowSpriteRef.current.scale.set(glowSize, glowSize * 0.76, 1);
      glowSpriteRef.current.position.y = -PITCH + layerOffsetY(-1, expand);
      const mat = glowSpriteRef.current.material as THREE.SpriteMaterial;
      mat.opacity = 0.64 + expand * 0.26;
    }

    // Pointer-steered monochrome rim/specular fill light.
    if (pointerLightRef.current) {
      const lx = 4.5 + state.pointerX * 5.5;
      const ly = 5.2 - state.pointerY * 3.5;
      const lz = 6.2 - state.pointerX * 2.2;
      const lightDamp = reducedMotion ? 1 : 1 - Math.exp(-dt * 7.0);
      pointerLightRef.current.position.x += (lx - pointerLightRef.current.position.x) * lightDamp;
      pointerLightRef.current.position.y += (ly - pointerLightRef.current.position.y) * lightDamp;
      pointerLightRef.current.position.z += (lz - pointerLightRef.current.position.z) * lightDamp;
      pointerLightRef.current.intensity = 14 + expand * 8;
    }
  });

  return (
    <>
      <color attach="background" args={['#060606']} />
      <fog attach="fog" args={['#060606', 20, 34]} />

      <ambientLight intensity={0.55} color="#ffffff" />
      <directionalLight position={[8, 13, 6]} intensity={1.65} color="#ffffff" />
      <directionalLight position={[-9, 5, -7]} intensity={0.72} color="#dcdcdc" />
      <pointLight ref={pointerLightRef} position={[4.5, 5.2, 6.2]} intensity={16} distance={20} decay={1.5} color="#ffffff" />

      <group ref={rootRef} position={[0, 0.1, 0]}>
        <FloorGrid />

        {/* Luminous internal core light + volumetric white halo */}
        <pointLight ref={coreLightRef} position={[0, -PITCH, 0]} intensity={28} distance={12} decay={1.4} color="#ffffff" />
        <sprite ref={glowSpriteRef} position={[0, -PITCH, 0]} scale={[6.8, 5.2, 1]}>
          <spriteMaterial
            map={resources.glowTex}
            color="#ffffff"
            transparent
            opacity={0.64}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>

        {/* Five sculpted layers */}
        {LAYER_KEYS.map((layerY, idx) => (
          <VoxelLayer
            key={layerY}
            layerY={layerY}
            voxels={voxelsByLayer[idx]!}
            boxGeo={resources.boxGeo}
            edgeGeo={resources.edgeGeo}
            darkMaterials={resources.darkMaterials}
            coreMaterial={resources.coreMaterial}
            accentMaterial={resources.accentMaterial}
            darkEdgeMaterial={resources.darkEdgeMaterial}
            brightEdgeMaterial={resources.brightEdgeMaterial}
            groupRef={(el) => {
              layerRefs.current[idx] = el;
            }}
          />
        ))}

        {/* Small floating satellite cubes around the perimeter */}
        <group ref={satGroupRef}>
          {SATELLITE_VOXELS.map((sat, i) => (
            <group key={i} position={[sat.x * PITCH, sat.y * PITCH, sat.z * PITCH]} scale={[sat.size, sat.size, sat.size]}>
              <mesh
                geometry={resources.satGeo}
                material={sat.bright ? resources.accentMaterial : resources.darkMaterials[1]!}
              />
              <lineSegments
                geometry={resources.satEdgeGeo}
                material={sat.bright ? resources.brightEdgeMaterial : resources.darkEdgeMaterial}
              />
            </group>
          ))}
        </group>
      </group>
    </>
  );
}

export default function HeroCubeCanvas({
  interaction,
  reducedMotion,
  onReady,
}: {
  interaction: MutableRefObject<CubeInteractionRef>;
  reducedMotion: boolean;
  onReady: () => void;
}) {
  return (
    <Canvas
      dpr={[1, 2]}
      frameloop={reducedMotion ? 'demand' : 'always'}
      camera={{ position: [12.2, 9.2, 12.2], fov: 26, near: 0.5, far: 65 }}
      gl={{ antialias: true, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }}
      onCreated={({ camera }) => {
        camera.lookAt(0, -0.15, 0);
      }}
    >
      <CubeSculpture interaction={interaction} reducedMotion={reducedMotion} onReady={onReady} />
    </Canvas>
  );
}
