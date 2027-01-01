"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { subscribeDeviceTilt } from "@/lib/halftone/deviceTilt";
import {
  computeLightDirection,
  computeTargetAngles,
  dampAngle,
  normalizePointer,
  type PointerTarget,
  viewModeToIndex,
} from "@/lib/halftone/sceneMath";
import {
  HALFTONE_FRAGMENT_SHADER,
  HALFTONE_VERTEX_SHADER,
} from "@/lib/halftone/shaders";
import {
  DEFAULT_HALFTONE_CONFIG,
  getHalftonePalette,
  getHalftoneStyle,
  type HalftoneConfig,
  hexToNormalizedRgb,
} from "@/lib/halftone/styles";

export interface HalftonePortrait3dProps {
  readonly config?: HalftoneConfig;
  readonly alt?: string;
  readonly colorSrc?: string;
  readonly depthSrc?: string;
  readonly maskSrc?: string;
  readonly trackWindowPointer?: boolean;
  readonly enableDeviceTilt?: boolean;
  readonly className?: string;
  readonly onReady?: () => void;
}

const DEFAULT_COLOR_SRC = "/halftone/portrait-color.webp?v=2";
const DEFAULT_DEPTH_SRC = "/halftone/portrait-depth.png?v=2";
const DEFAULT_MASK_SRC = "/halftone/portrait-mask.png?v=2";

const MESH_SEGMENTS = 180;
const MAX_TILT_RAD = 0.26;

interface SceneUniforms {
  [uniform: string]: THREE.IUniform<unknown>;
  uColorMap: THREE.IUniform<THREE.Texture | null>;
  uDepthMap: THREE.IUniform<THREE.Texture | null>;
  uMaskMap: THREE.IUniform<THREE.Texture | null>;
  uResolution: THREE.IUniform<THREE.Vector2>;
  uTexelSize: THREE.IUniform<THREE.Vector2>;
  uDepthStrength: THREE.IUniform<number>;
  uLightMix: THREE.IUniform<number>;
  uCellSize: THREE.IUniform<number>;
  uAngleRad: THREE.IUniform<number>;
  uContrast: THREE.IUniform<number>;
  uBrightness: THREE.IUniform<number>;
  uWaveAmp: THREE.IUniform<number>;
  uWaveFreq: THREE.IUniform<number>;
  uTime: THREE.IUniform<number>;
  uStyleIndex: THREE.IUniform<number>;
  uViewMode: THREE.IUniform<number>;
  uInvertTone: THREE.IUniform<number>;
  uLightDir: THREE.IUniform<THREE.Vector3>;
  uInkColor: THREE.IUniform<THREE.Vector3>;
  uBgColor: THREE.IUniform<THREE.Vector3>;
}

function createUniforms(config: HalftoneConfig): SceneUniforms {
  const palette = getHalftonePalette(config.paletteId);
  const styleDef = getHalftoneStyle(config.style);
  const ink = hexToNormalizedRgb(palette.ink);
  const bg = hexToNormalizedRgb(palette.background);

  return {
    uColorMap: { value: null },
    uDepthMap: { value: null },
    uMaskMap: { value: null },
    uResolution: { value: new THREE.Vector2(1, 1) },
    uTexelSize: { value: new THREE.Vector2(1 / 1024, 1 / 1024) },
    uDepthStrength: { value: config.depthStrength },
    uLightMix: { value: config.lightMix },
    uCellSize: { value: config.cellSize },
    uAngleRad: { value: (config.angleDeg * Math.PI) / 180 },
    uContrast: { value: config.contrast },
    uBrightness: { value: config.brightness },
    uWaveAmp: { value: config.waveAmp },
    uWaveFreq: { value: config.waveFreq },
    uTime: { value: 0 },
    uStyleIndex: { value: styleDef.index },
    uViewMode: { value: viewModeToIndex(config.viewMode) },
    uInvertTone: { value: config.invertTone ? 1 : 0 },
    uLightDir: { value: new THREE.Vector3(0.35, 0.42, 0.92).normalize() },
    uInkColor: { value: new THREE.Vector3(ink[0], ink[1], ink[2]) },
    uBgColor: { value: new THREE.Vector3(bg[0], bg[1], bg[2]) },
  };
}

function syncUniforms(
  uniforms: SceneUniforms,
  config: HalftoneConfig,
  dpr: number,
): void {
  const palette = getHalftonePalette(config.paletteId);
  const styleDef = getHalftoneStyle(config.style);
  const ink = hexToNormalizedRgb(palette.ink);
  const bg = hexToNormalizedRgb(palette.background);

  uniforms.uDepthStrength.value = config.depthStrength;
  uniforms.uLightMix.value = config.lightMix;
  uniforms.uCellSize.value = config.cellSize * dpr;
  uniforms.uAngleRad.value = (config.angleDeg * Math.PI) / 180;
  uniforms.uContrast.value = config.contrast;
  uniforms.uBrightness.value = config.brightness;
  uniforms.uWaveAmp.value = config.waveAmp;
  uniforms.uWaveFreq.value = config.waveFreq;
  uniforms.uStyleIndex.value = styleDef.index;
  uniforms.uViewMode.value = viewModeToIndex(config.viewMode);
  uniforms.uInvertTone.value = config.invertTone ? 1 : 0;
  uniforms.uInkColor.value.set(ink[0], ink[1], ink[2]);
  uniforms.uBgColor.value.set(bg[0], bg[1], bg[2]);
}

function configureTexture(texture: THREE.Texture): THREE.Texture {
  texture.colorSpace = THREE.NoColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}

export default function HalftonePortrait3d({
  config = DEFAULT_HALFTONE_CONFIG,
  alt = "Marcos Lima",
  colorSrc = DEFAULT_COLOR_SRC,
  depthSrc = DEFAULT_DEPTH_SRC,
  maskSrc = DEFAULT_MASK_SRC,
  trackWindowPointer = false,
  enableDeviceTilt = false,
  className = "",
  onReady,
}: HalftonePortrait3dProps) {
  const containerRef = useRef<HTMLElement | null>(null);
  const uniformsRef = useRef<SceneUniforms | null>(null);
  const configRef = useRef<HalftoneConfig>(config);
  const dprRef = useRef<number>(1);
  const pointerRef = useRef<PointerTarget>({ x: 0, y: 0 });
  const hasLiveTiltRef = useRef<boolean>(false);
  const onReadyRef = useRef(onReady);

  configRef.current = config;
  onReadyRef.current = onReady;

  useEffect(() => {
    if (uniformsRef.current) {
      syncUniforms(uniformsRef.current, config, dprRef.current);
    }
  }, [config]);

  useEffect(() => {
    if (!enableDeviceTilt) {
      return;
    }

    return subscribeDeviceTilt((target) => {
      hasLiveTiltRef.current = true;
      pointerRef.current = target;
    });
  }, [enableDeviceTilt]);

  useEffect(() => {
    if (!trackWindowPointer) {
      return;
    }

    const handleWindowPointerMove = (event: PointerEvent) => {
      if (
        (enableDeviceTilt &&
          hasLiveTiltRef.current &&
          event.pointerType === "touch") ||
        window.innerWidth <= 0 ||
        window.innerHeight <= 0
      ) {
        return;
      }
      pointerRef.current = normalizePointer(event.clientX, event.clientY, {
        left: 0,
        top: 0,
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };

    const handleWindowLeave = () => {
      pointerRef.current = { x: 0, y: 0 };
    };

    window.addEventListener("pointermove", handleWindowPointerMove, {
      passive: true,
    });
    document.addEventListener("mouseleave", handleWindowLeave);

    return () => {
      window.removeEventListener("pointermove", handleWindowPointerMove);
      document.removeEventListener("mouseleave", handleWindowLeave);
    };
  }, [trackWindowPointer, enableDeviceTilt]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    dprRef.current = dpr;
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 0);

    const canvas = renderer.domElement;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 20);
    camera.position.set(0, 0, 3.05);

    const uniforms = createUniforms(configRef.current);
    syncUniforms(uniforms, configRef.current, dpr);
    uniformsRef.current = uniforms;

    const geometry = new THREE.PlaneGeometry(
      1.85,
      1.85,
      MESH_SEGMENTS,
      MESH_SEGMENTS,
    );
    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: HALFTONE_VERTEX_SHADER,
      fragmentShader: HALFTONE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: true,
      side: THREE.FrontSide,
    });

    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const resize = () => {
      const width = Math.max(container.clientWidth, 1);
      const height = Math.max(container.clientHeight, 1);
      const currentDpr = Math.min(window.devicePixelRatio || 1, 2);
      dprRef.current = currentDpr;
      renderer.setPixelRatio(currentDpr);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      uniforms.uResolution.value.set(width * currentDpr, height * currentDpr);
      uniforms.uCellSize.value = configRef.current.cellSize * currentDpr;
    };

    resize();
    const resizeObserver =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    resizeObserver?.observe(container);

    let disposed = false;
    const loadedTextures: THREE.Texture[] = [];
    const loader = new THREE.TextureLoader();

    Promise.all([
      loader.loadAsync(colorSrc),
      loader.loadAsync(depthSrc),
      loader.loadAsync(maskSrc),
    ])
      .then(([colorTex, depthTex, maskTex]) => {
        if (disposed) {
          colorTex.dispose();
          depthTex.dispose();
          maskTex.dispose();
          return;
        }
        configureTexture(colorTex);
        configureTexture(depthTex);
        configureTexture(maskTex);
        loadedTextures.push(colorTex, depthTex, maskTex);

        uniforms.uColorMap.value = colorTex;
        uniforms.uDepthMap.value = depthTex;
        uniforms.uMaskMap.value = maskTex;

        const img = depthTex.image as
          | { width?: number; height?: number }
          | undefined;
        if (img?.width && img?.height) {
          uniforms.uTexelSize.value.set(1 / img.width, 1 / img.height);
        }

        onReadyRef.current?.();
      })
      .catch(() => {
        // Silently ignore aborted texture loads on unmount
      });

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isCoarsePointer =
      typeof window !== "undefined" &&
      window.matchMedia("(pointer: coarse)").matches;

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let waveTime = 0;
    let currentRotX = 0;
    let currentRotY = 0;

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const cfg = configRef.current;
      const allowMotion = !prefersReducedMotion;
      const useIdleMotion =
        allowMotion &&
        (cfg.autoRotate ||
          (enableDeviceTilt && isCoarsePointer && !hasLiveTiltRef.current));

      if (allowMotion) {
        elapsed += dt;
        if (cfg.animateWave) {
          waveTime += dt * 1.15;
        }
      }

      uniforms.uTime.value = waveTime;

      const targets = computeTargetAngles(
        pointerRef.current,
        elapsed,
        useIdleMotion,
        MAX_TILT_RAD,
      );

      currentRotX = dampAngle(currentRotX, targets.rotX, 6.5, dt);
      currentRotY = dampAngle(currentRotY, targets.rotY, 6.5, dt);
      mesh.rotation.x = currentRotX;
      mesh.rotation.y = currentRotY;

      const light = computeLightDirection(
        pointerRef.current,
        elapsed,
        useIdleMotion,
      );
      uniforms.uLightDir.value.set(light.x, light.y, light.z);

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      for (const tex of loadedTextures) {
        tex.dispose();
      }
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      uniformsRef.current = null;
      canvas.remove();
    };
  }, [colorSrc, depthSrc, maskSrc, enableDeviceTilt]);

  const handlePointerMove = (event: React.PointerEvent<HTMLElement>) => {
    if (trackWindowPointer) {
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    pointerRef.current = normalizePointer(event.clientX, event.clientY, rect);
  };

  const handlePointerLeave = () => {
    if (trackWindowPointer) {
      return;
    }
    pointerRef.current = { x: 0, y: 0 };
  };

  return (
    <figure
      ref={containerRef}
      aria-label={alt}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative m-0 h-full w-full select-none ${className}`}
    />
  );
}
