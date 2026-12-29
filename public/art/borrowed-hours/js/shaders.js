import * as THREE from 'three';
import { PALETTE } from './palette.js';

const SHADER_PATHS = {
  engravingVert: './shaders/engraving/engraving.vert.glsl',
  engravingFrag: './shaders/engraving/engraving.frag.glsl',
  outlineVert: './shaders/engraving/outline.vert.glsl',
  outlineFrag: './shaders/engraving/outline.frag.glsl',
  flameVert: './shaders/flame/flame.vert.glsl',
  flameFrag: './shaders/flame/flame.frag.glsl',
  burningPaperVert: './shaders/flame/burning-paper.vert.glsl',
  burningPaperFrag: './shaders/flame/burning-paper.frag.glsl',
  crtVert: './shaders/crt/crt.vert.glsl',
  crtFrag: './shaders/crt/crt.frag.glsl',
  postVert: './shaders/postprocessing/post.vert.glsl',
  brightFrag: './shaders/postprocessing/bright.frag.glsl',
  blurFrag: './shaders/postprocessing/blur.frag.glsl',
  compositeFrag: './shaders/postprocessing/composite.frag.glsl',
};

export async function loadShaders() {
  const entries = await Promise.all(
    Object.entries(SHADER_PATHS).map(async ([key, path]) => {
      const res = await fetch(path);
      if (!res.ok) throw new Error(`Failed to load shader ${path}: ${res.status}`);
      return [key, await res.text()];
    }),
  );
  return Object.fromEntries(entries);
}

/**
 * Factory for custom copperplate / woodblock / risograph engraving materials.
 */
export function createMaterialFactory(shaders, sharedUniforms) {
  function createEngravingMaterial({
    baseInk = PALETTE.electricBlue,
    shadowInk = PALETTE.deepViolet,
    highlightInk = PALETTE.boneWhite,
    rimInk = PALETTE.phosphorGreen,
    hatchScale = 24.0,
    hatchAngle = 0.25,
    hatchMode = 0.0,
    inkDensity = 1.0,
    crossWeight = 0.72,
    rimStrength = 0.75,
    curvatureBoost = 0.85,
    lightResponsiveness = 0.85,
    emissiveLift = 0.0,
    side = THREE.FrontSide,
  } = {}) {
    return new THREE.ShaderMaterial({
      vertexShader: shaders.engravingVert,
      fragmentShader: shaders.engravingFrag,
      side,
      uniforms: {
        uTime: sharedUniforms.uTime,
        uWorldTime: sharedUniforms.uWorldTime,
        uResolution: sharedUniforms.uResolution,
        uFlamePos: sharedUniforms.uFlamePos,
        uFlameColor: sharedUniforms.uFlameColor,
        uFlameSecondary: sharedUniforms.uFlameSecondary,
        uFlameIntensity: sharedUniforms.uFlameIntensity,
        uLampPos: sharedUniforms.uLampPos,
        uLampDir: sharedUniforms.uLampDir,
        uLampColor: sharedUniforms.uLampColor,
        uLampIntensity: sharedUniforms.uLampIntensity,
        uCrtGreenPos: sharedUniforms.uCrtGreenPos,
        uCrtGreenColor: sharedUniforms.uCrtGreenColor,
        uCrtGreenIntensity: sharedUniforms.uCrtGreenIntensity,
        uCrtMagentaPos: sharedUniforms.uCrtMagentaPos,
        uCrtMagentaColor: sharedUniforms.uCrtMagentaColor,
        uCrtMagentaIntensity: sharedUniforms.uCrtMagentaIntensity,
        uColorDrain: sharedUniforms.uColorDrain,

        uBaseInk: { value: baseInk.clone() },
        uShadowInk: { value: shadowInk.clone() },
        uHighlightInk: { value: highlightInk.clone() },
        uRimInk: { value: rimInk.clone() },
        uHatchScale: { value: hatchScale },
        uHatchAngle: { value: hatchAngle },
        uHatchMode: { value: hatchMode },
        uInkDensity: { value: inkDensity },
        uCrossWeight: { value: crossWeight },
        uRimStrength: { value: rimStrength },
        uCurvatureBoost: { value: curvatureBoost },
        uLightResponsiveness: { value: lightResponsiveness },
        uEmissiveLift: { value: emissiveLift },
      },
    });
  }

  function createOutlineMaterial({
    color = PALETTE.carbonBlack,
    litColor = PALETTE.phosphorGreen,
    lightTint = 0.55,
    thickness = 0.0085,
  } = {}) {
    return new THREE.ShaderMaterial({
      vertexShader: shaders.outlineVert,
      fragmentShader: shaders.outlineFrag,
      side: THREE.BackSide,
      uniforms: {
        uThickness: { value: thickness },
        uOutlineColor: { value: color.clone() },
        uLitOutlineColor: { value: litColor.clone() },
        uLightTint: { value: lightTint },
        uFlamePos: sharedUniforms.uFlamePos,
        uFlameIntensity: sharedUniforms.uFlameIntensity,
        uCrtGreenPos: sharedUniforms.uCrtGreenPos,
        uCrtGreenIntensity: sharedUniforms.uCrtGreenIntensity,
        uColorDrain: sharedUniforms.uColorDrain,
      },
    });
  }

  /**
   * Adds an engraved mesh with an optional inverted-hull graphic outline and/or crisp technical edge lines.
   */
  function createEngravedMesh(
    geometry,
    matOpts,
    {
      outline = true,
      outlineColor = PALETTE.carbonBlack,
      outlineLitColor = PALETTE.phosphorGreen,
      outlineLightTint = 0.55,
      outlineThickness = 0.008,
      creases = false,
      creaseThreshold = 26,
      creaseColor = PALETTE.phosphorGreen,
      creaseOpacity = 0.58,
    } = {},
  ) {
    const group = new THREE.Group();
    const mat = createEngravingMaterial(matOpts);
    const mesh = new THREE.Mesh(geometry, mat);
    group.add(mesh);

    if (outline) {
      const outlineMat = createOutlineMaterial({
        color: outlineColor,
        litColor: outlineLitColor,
        lightTint: outlineLightTint,
        thickness: outlineThickness,
      });
      const hull = new THREE.Mesh(geometry, outlineMat);
      hull.renderOrder = -1;
      group.add(hull);
    }

    if (creases) {
      const edges = new THREE.EdgesGeometry(geometry, creaseThreshold);
      const lineMat = new THREE.LineBasicMaterial({
        color: creaseColor,
        transparent: creaseOpacity < 1,
        opacity: creaseOpacity,
        depthWrite: false,
      });
      const lines = new THREE.LineSegments(edges, lineMat);
      lines.scale.setScalar(1.0018);
      group.add(lines);
    }

    group.userData.mainMesh = mesh;
    return group;
  }

  function createFlameMaterial({ seed = 0.0, layerType = 0.0, side = THREE.DoubleSide } = {}) {
    return new THREE.ShaderMaterial({
      vertexShader: shaders.flameVert,
      fragmentShader: shaders.flameFrag,
      side,
      uniforms: {
        uFlameTime: sharedUniforms.uFlameTime,
        uFlameSurge: sharedUniforms.uFlameSurge,
        uFlameFace: sharedUniforms.uFlameFace,
        uFlameLean: sharedUniforms.uFlameLean,
        uColorDrain: sharedUniforms.uColorDrain,
        uSeed: { value: seed },
        uLayerType: { value: layerType },
      },
    });
  }

  function createBurningPaperMaterial({ seed = 0.0, burnLevel = 0.14 } = {}) {
    return new THREE.ShaderMaterial({
      vertexShader: shaders.burningPaperVert,
      fragmentShader: shaders.burningPaperFrag,
      side: THREE.DoubleSide,
      uniforms: {
        uFlameTime: sharedUniforms.uFlameTime,
        uFlameLean: sharedUniforms.uFlameLean,
        uColorDrain: sharedUniforms.uColorDrain,
        uSeed: { value: seed },
        uBurnLevel: { value: burnLevel },
      },
    });
  }

  function createCRTMaterial({ map, tint = PALETTE.phosphorGreen, scanlineCount = 135.0 } = {}) {
    return new THREE.ShaderMaterial({
      vertexShader: shaders.crtVert,
      fragmentShader: shaders.crtFrag,
      uniforms: {
        uMap: { value: map },
        uWorldTime: sharedUniforms.uWorldTime,
        uColorDrain: sharedUniforms.uColorDrain,
        uGlitch: { value: 0.0 },
        uSignalLoss: { value: 0.0 },
        uTint: { value: tint.clone() },
        uScanlineCount: { value: scanlineCount },
      },
    });
  }

  /**
   * Subtle engraved steam ribbon shader for the abandoned coffee mug.
   */
  function createSteamMaterial() {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uWorldTime: sharedUniforms.uWorldTime,
        uColorDrain: sharedUniforms.uColorDrain,
      },
      vertexShader: `
        uniform float uWorldTime;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          float h = uv.y;
          p.x += sin(h * 7.5 - uWorldTime * 1.15) * 0.042 * h;
          p.z += cos(h * 5.8 - uWorldTime * 0.92) * 0.032 * h;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        precision highp float;
        uniform float uWorldTime;
        uniform float uColorDrain;
        varying vec2 vUv;
        void main() {
          float center = 1.0 - abs(vUv.x - 0.5) * 2.0;
          float fadeY = smoothstep(0.0, 0.16, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y));
          float wisp = sin(vUv.x * 16.0 + sin(vUv.y * 10.0 - uWorldTime * 1.2) * 2.4);
          float stroke = smoothstep(0.15, 0.65, wisp) * smoothstep(0.15, 0.85, center);
          float alpha = stroke * fadeY * 0.42;
          if (alpha < 0.04) discard;
          vec3 col = mix(vec3(0.9608, 0.6275, 0.0), vec3(0.9098, 0.8941, 0.8627), vUv.y);
          if (uColorDrain > 0.001) {
            col = mix(col, vec3(0.9098, 0.8941, 0.8627), uColorDrain);
          }
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
  }

  return {
    createEngravingMaterial,
    createOutlineMaterial,
    createEngravedMesh,
    createFlameMaterial,
    createBurningPaperMaterial,
    createCRTMaterial,
    createSteamMaterial,
  };
}

/**
 * Custom restrained multi-pass post-processing pipeline:
 * 1) Full-res scene target
 * 2) Selective bright extract (half-res)
 * 3) Tight 2-pass separable phosphor halo blur
 * 4) Crisp composite with risograph misregistration, Bayer dithering, fine scanlines, film grain & vignette
 */
export function createPostProcess(renderer, shaders, sharedUniforms, { reducedMotion = false } = {}) {
  const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const fsGeo = new THREE.BufferGeometry();
  fsGeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  fsGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));

  const rtOpts = {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat,
    type: THREE.HalfFloatType,
  };

  const sceneRT = new THREE.WebGLRenderTarget(1, 1, { ...rtOpts, samples: 4 });
  const bloomA = new THREE.WebGLRenderTarget(1, 1, rtOpts);
  const bloomB = new THREE.WebGLRenderTarget(1, 1, rtOpts);

  const brightMat = new THREE.ShaderMaterial({
    vertexShader: shaders.postVert,
    fragmentShader: shaders.brightFrag,
    uniforms: { tDiffuse: { value: null } },
    depthTest: false,
    depthWrite: false,
  });

  const blurMat = new THREE.ShaderMaterial({
    vertexShader: shaders.postVert,
    fragmentShader: shaders.blurFrag,
    uniforms: {
      tDiffuse: { value: null },
      uDirection: { value: new THREE.Vector2(1, 0) },
      uTexelSize: { value: new THREE.Vector2(1 / 512, 1 / 512) },
    },
    depthTest: false,
    depthWrite: false,
  });

  const compositeMat = new THREE.ShaderMaterial({
    vertexShader: shaders.postVert,
    fragmentShader: shaders.compositeFrag,
    uniforms: {
      tScene: { value: sceneRT.texture },
      tBloom: { value: bloomA.texture },
      uResolution: sharedUniforms.uResolution,
      uTime: sharedUniforms.uTime,
      uGlobalGlitch: sharedUniforms.uGlobalGlitch,
      uColorDrain: sharedUniforms.uColorDrain,
      uReducedMotion: { value: reducedMotion ? 1.0 : 0.0 },
    },
    depthTest: false,
    depthWrite: false,
  });

  const fsMesh = new THREE.Mesh(fsGeo, brightMat);
  const fsScene = new THREE.Scene();
  fsScene.add(fsMesh);

  let bloomEnabled = true;

  function resize(width, height, dpr) {
    const pw = Math.max(1, Math.floor(width * dpr));
    const ph = Math.max(1, Math.floor(height * dpr));
    sceneRT.setSize(pw, ph);

    const bw = Math.max(1, Math.floor(pw * 0.42));
    const bh = Math.max(1, Math.floor(ph * 0.42));
    bloomA.setSize(bw, bh);
    bloomB.setSize(bw, bh);
    blurMat.uniforms.uTexelSize.value.set(1 / bw, 1 / bh);
    sharedUniforms.uResolution.value.set(pw, ph);
  }

  function setBloomEnabled(enabled) {
    bloomEnabled = enabled;
  }

  function render(scene, camera) {
    renderer.setRenderTarget(sceneRT);
    renderer.clear();
    renderer.render(scene, camera);

    if (bloomEnabled) {
      // Selective bright pass
      fsMesh.material = brightMat;
      brightMat.uniforms.tDiffuse.value = sceneRT.texture;
      renderer.setRenderTarget(bloomA);
      renderer.render(fsScene, fsCam);

      // Horizontal blur
      fsMesh.material = blurMat;
      blurMat.uniforms.tDiffuse.value = bloomA.texture;
      blurMat.uniforms.uDirection.value.set(1.25, 0.0);
      renderer.setRenderTarget(bloomB);
      renderer.render(fsScene, fsCam);

      // Vertical blur
      blurMat.uniforms.tDiffuse.value = bloomB.texture;
      blurMat.uniforms.uDirection.value.set(0.0, 1.25);
      renderer.setRenderTarget(bloomA);
      renderer.render(fsScene, fsCam);
    }

    // Final composite to screen
    fsMesh.material = compositeMat;
    compositeMat.uniforms.tScene.value = sceneRT.texture;
    compositeMat.uniforms.tBloom.value = bloomEnabled ? bloomA.texture : sceneRT.texture;
    renderer.setRenderTarget(null);
    renderer.render(fsScene, fsCam);
  }

  function dispose() {
    sceneRT.dispose();
    bloomA.dispose();
    bloomB.dispose();
    fsGeo.dispose();
    brightMat.dispose();
    blurMat.dispose();
    compositeMat.dispose();
  }

  return { resize, render, setBloomEnabled, dispose };
}
