"use client";

import { useEffect, useRef, useState } from "react";
import {
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import {
  buildFallbackGradient,
  capBackgroundPixelRatio,
  createEtherealPalette,
  type EtherealPalette,
  INITIAL_BACKGROUND_HEX,
} from "./palette";
import { etherealFragmentShader, etherealVertexShader } from "./shaders";

export interface EtherealBackgroundProps {
  readonly onPaletteChange?: (palette: EtherealPalette) => void;
}

export default function EtherealBackground({
  onPaletteChange,
}: EtherealBackgroundProps) {
  const canvasReference = useRef<HTMLCanvasElement>(null);
  const onPaletteChangeReference = useRef(onPaletteChange);
  const [fallbackGradient, setFallbackGradient] = useState<string | null>(null);

  useEffect(() => {
    onPaletteChangeReference.current = onPaletteChange;
  }, [onPaletteChange]);

  useEffect(() => {
    const canvas = canvasReference.current;
    if (!canvas) {
      return;
    }

    const palette = createEtherealPalette();
    onPaletteChangeReference.current?.(palette);
    let renderer: WebGLRenderer;

    try {
      renderer = new WebGLRenderer({
        canvas,
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: "default",
      });
    } catch {
      setFallbackGradient(buildFallbackGradient(palette));
      return;
    }

    const isCoarsePointer =
      window.matchMedia?.("(pointer: coarse)").matches ?? false;
    const reducedMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    const scene = new Scene();
    const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const geometry = new PlaneGeometry(2, 2);

    const uniforms = {
      uTime: { value: 0 },
      uResolution: { value: new Vector2(1, 1) },
      uPointer: { value: new Vector2(0.5, 0.5) },
      uPointerStrength: { value: 0 },
      uSeed: { value: palette.seed },
      uBase: {
        value: new Vector3(palette.base[0], palette.base[1], palette.base[2]),
      },
      uPrimary: {
        value: new Vector3(
          palette.primary[0],
          palette.primary[1],
          palette.primary[2],
        ),
      },
      uSecondary: {
        value: new Vector3(
          palette.secondary[0],
          palette.secondary[1],
          palette.secondary[2],
        ),
      },
      uTertiary: {
        value: new Vector3(
          palette.tertiary[0],
          palette.tertiary[1],
          palette.tertiary[2],
        ),
      },
      uHighlight: {
        value: new Vector3(
          palette.highlight[0],
          palette.highlight[1],
          palette.highlight[2],
        ),
      },
    };

    const material = new ShaderMaterial({
      vertexShader: etherealVertexShader,
      fragmentShader: etherealFragmentShader,
      uniforms,
      depthWrite: false,
      depthTest: false,
    });

    const quad = new Mesh(geometry, material);
    scene.add(quad);

    const updateSize = () => {
      const width = Math.max(1, window.innerWidth);
      const height = Math.max(1, window.innerHeight);
      const pixelRatio = capBackgroundPixelRatio(
        window.devicePixelRatio,
        isCoarsePointer,
      );
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(width, height, false);
      uniforms.uResolution.value.set(
        Math.max(1, Math.round(width * pixelRatio)),
        Math.max(1, Math.round(height * pixelRatio)),
      );
    };

    updateSize();

    const targetPointer = new Vector2(0.5, 0.5);
    let targetPointerStrength = 0;

    const handlePointerMove = (event: PointerEvent) => {
      const width = Math.max(1, window.innerWidth);
      const height = Math.max(1, window.innerHeight);
      targetPointer.set(event.clientX / width, 1 - event.clientY / height);
      targetPointerStrength = 1;
    };

    const handlePointerRelease = () => {
      targetPointerStrength = 0;
    };

    let animationFrameId = 0;
    let lastTimestamp = performance.now();
    let elapsedSeconds = 0;

    const renderFrame = (now: number) => {
      const deltaSeconds = Math.min(
        0.05,
        Math.max(0, (now - lastTimestamp) / 1000),
      );
      lastTimestamp = now;
      elapsedSeconds += deltaSeconds;

      uniforms.uTime.value = elapsedSeconds;
      uniforms.uPointer.value.lerp(
        targetPointer,
        Math.min(1, deltaSeconds * 3.5),
      );
      uniforms.uPointerStrength.value +=
        (targetPointerStrength - uniforms.uPointerStrength.value) *
        Math.min(1, deltaSeconds * 2.5);

      renderer.render(scene, camera);
      animationFrameId = window.requestAnimationFrame(renderFrame);
    };

    const handleResize = () => {
      updateSize();
      if (reducedMotion) {
        renderer.render(scene, camera);
      }
    };

    const handleVisibilityChange = () => {
      if (reducedMotion) {
        return;
      }
      if (document.hidden) {
        window.cancelAnimationFrame(animationFrameId);
        animationFrameId = 0;
      } else if (animationFrameId === 0) {
        lastTimestamp = performance.now();
        animationFrameId = window.requestAnimationFrame(renderFrame);
      }
    };

    window.addEventListener("resize", handleResize);
    window.addEventListener("pointermove", handlePointerMove, {
      passive: true,
    });
    window.addEventListener("pointerleave", handlePointerRelease);
    window.addEventListener("pointerup", handlePointerRelease);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    if (reducedMotion) {
      renderer.render(scene, camera);
    } else {
      animationFrameId = window.requestAnimationFrame(renderFrame);
    }

    return () => {
      window.cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerleave", handlePointerRelease);
      window.removeEventListener("pointerup", handlePointerRelease);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, []);

  if (fallbackGradient) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{ background: fallbackGradient }}
      />
    );
  }

  return (
    <canvas
      ref={canvasReference}
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
      style={{ backgroundColor: INITIAL_BACKGROUND_HEX }}
    />
  );
}
