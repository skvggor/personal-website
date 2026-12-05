"use client";

import { useEffect, useRef } from "react";
import { sampleAmbientToneIndex } from "@/lib/pixel/dither";
import { type PixelThemeConfig, rgbToCss } from "@/lib/pixel/palettes";

export interface PixelAmbientBackgroundProps {
  readonly theme: PixelThemeConfig;
  readonly pixelSize?: number;
  readonly animated?: boolean;
}

const FRAME_INTERVAL_MS = 1000 / 16;

export default function PixelAmbientBackground({
  theme,
  pixelSize = 6,
  animated = true,
}: PixelAmbientBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: 0.5, y: 0.5 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return;
    }

    let cols = 1;
    let rows = 1;

    const resize = () => {
      cols = Math.max(24, Math.ceil(window.innerWidth / pixelSize));
      rows = Math.max(16, Math.ceil(window.innerHeight / pixelSize));
      canvas.width = cols;
      canvas.height = rows;
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (window.innerWidth <= 0 || window.innerHeight <= 0) {
        return;
      }
      pointerRef.current = {
        x: event.clientX / window.innerWidth,
        y: event.clientY / window.innerHeight,
      };
    };

    const draw = (timeSeconds: number) => {
      const imageData = ctx.createImageData(cols, rows);
      const data = imageData.data;
      const { x: px, y: py } = pointerRef.current;
      const tones = theme.ambientTones;

      for (let y = 0; y < rows; y += 1) {
        for (let x = 0; x < cols; x += 1) {
          const toneIndex = sampleAmbientToneIndex(
            x,
            y,
            cols,
            rows,
            timeSeconds,
            px,
            py,
          );
          const color = tones[toneIndex];
          const offset = (y * cols + x) * 4;
          data[offset] = color[0];
          data[offset + 1] = color[1];
          data[offset + 2] = color[2];
          data[offset + 3] = 255;
        }
      }

      ctx.putImageData(imageData, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", handlePointerMove, {
      passive: true,
    });

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (!animated || prefersReducedMotion) {
      draw(0);
      return () => {
        window.removeEventListener("resize", resize);
        window.removeEventListener("pointermove", handlePointerMove);
      };
    }

    let rafId = 0;
    let lastDraw = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      if (now - lastDraw >= FRAME_INTERVAL_MS) {
        lastDraw = now;
        draw((now - startTime) / 1000);
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", handlePointerMove);
    };
  }, [theme, pixelSize, animated]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 h-full w-full"
      style={{
        imageRendering: "pixelated",
        backgroundColor: rgbToCss(theme.bg),
      }}
    />
  );
}
