"use client";

import { useEffect, useRef } from "react";
import { subscribeDeviceTilt } from "@/lib/halftone/deviceTilt";

export interface HalftoneAmbientBackgroundProps {
  readonly animated?: boolean;
  readonly pitch?: number;
  readonly maxRadius?: number;
  readonly dotOpacity?: number;
}

const BG_COLOR = "#161411";
const DOT_RGB = "212, 196, 168";
const ANGLE_RAD = (17 * Math.PI) / 180;
const HEX_ROW_RATIO = 0.8660254;
const FRAME_INTERVAL_MS = 1000 / 30;

export interface DrawHalftoneAmbientOptions {
  readonly ctx: CanvasRenderingContext2D;
  readonly width: number;
  readonly height: number;
  readonly timeSeconds: number;
  readonly pointerX: number;
  readonly pointerY: number;
  readonly pitch?: number;
  readonly maxRadius?: number;
  readonly dotOpacity?: number;
}

export function drawHalftoneAmbientFrame({
  ctx,
  width,
  height,
  timeSeconds,
  pointerX,
  pointerY,
  pitch = 18,
  maxRadius = 4.4,
  dotOpacity = 0.24,
}: DrawHalftoneAmbientOptions): void {
  ctx.fillStyle = BG_COLOR;
  ctx.fillRect(0, 0, width, height);

  const cosA = Math.cos(ANGLE_RAD);
  const sinA = Math.sin(ANGLE_RAD);
  const cx = width * 0.5;
  const cy = height * 0.5;
  const diag = Math.hypot(width, height) * 0.6;
  const rowStep = pitch * HEX_ROW_RATIO;
  const nx = Math.ceil(diag / pitch);
  const ny = Math.ceil(diag / rowStep);

  const px = pointerX * width;
  const py = pointerY * height;
  const influenceRadius = Math.max(1, Math.min(width, height) * 0.42);
  const t = timeSeconds * 0.55;

  ctx.fillStyle = `rgba(${DOT_RGB}, ${dotOpacity})`;
  ctx.beginPath();

  for (let r = -ny; r <= ny; r += 1) {
    const stagger = (Math.abs(r) % 2) * 0.5;
    const v = r * rowStep;

    for (let c = -nx; c <= nx; c += 1) {
      const u = (c + stagger) * pitch;
      const x = cx + u * cosA - v * sinA;
      const y = cy + u * sinA + v * cosA;

      if (x < -pitch || x > width + pitch || y < -pitch || y > height + pitch) {
        continue;
      }

      const wave =
        0.5 +
        0.28 * Math.sin(x * 0.0055 + t * 1.4 + Math.cos(y * 0.0045 - t * 0.8)) +
        0.22 * Math.cos(y * 0.006 - t * 1.1);

      const dist = Math.hypot(x - px, y - py);
      const pointerBoost = Math.max(0, 1 - dist / influenceRadius);
      const tone = Math.min(
        1,
        wave * 0.68 + pointerBoost * pointerBoost * 0.55,
      );
      const radius = tone * maxRadius;

      if (radius < 0.45) {
        continue;
      }

      ctx.moveTo(x + radius, y);
      ctx.arc(x, y, radius, 0, Math.PI * 2);
    }
  }

  ctx.fill();
}

export default function HalftoneAmbientBackground({
  animated = true,
  pitch = 18,
  maxRadius = 4.4,
  dotOpacity = 0.24,
}: HalftoneAmbientBackgroundProps) {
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

    let width = Math.max(1, window.innerWidth);
    let height = Math.max(1, window.innerHeight);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    let hasLiveTilt = false;

    const handlePointerMove = (event: PointerEvent) => {
      if (
        (hasLiveTilt && event.pointerType === "touch") ||
        window.innerWidth <= 0 ||
        window.innerHeight <= 0
      ) {
        return;
      }
      pointerRef.current = {
        x: event.clientX / window.innerWidth,
        y: event.clientY / window.innerHeight,
      };
    };

    const paint = (timeSeconds: number) => {
      drawHalftoneAmbientFrame({
        ctx,
        width,
        height,
        timeSeconds,
        pointerX: pointerRef.current.x,
        pointerY: pointerRef.current.y,
        pitch,
        maxRadius,
        dotOpacity,
      });
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", handlePointerMove, {
      passive: true,
    });
    const unsubscribeTilt = subscribeDeviceTilt((target) => {
      hasLiveTilt = true;
      pointerRef.current = {
        x: (target.x + 1) * 0.5,
        y: (1 - target.y) * 0.5,
      };
    });

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (!animated || prefersReducedMotion) {
      paint(0);
      return () => {
        unsubscribeTilt();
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
        paint((now - startTime) / 1000);
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      unsubscribeTilt();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", handlePointerMove);
    };
  }, [animated, pitch, maxRadius, dotOpacity]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 h-full w-full"
      style={{ backgroundColor: BG_COLOR }}
    />
  );
}
