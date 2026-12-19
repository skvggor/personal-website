"use client";

import { useEffect, useRef } from "react";

interface PixelMeltOverlayProps {
  /** Changes trigger a one-shot pixelated sweep over the parent box */
  readonly triggerKey: string;
  /** Stagger delay as a fraction of the total duration (0..0.4) */
  readonly delay?: number;
  /** Block size in CSS pixels */
  readonly cell?: number;
  /** Total duration in milliseconds */
  readonly durationMs?: number;
  /** Skip animation when user prefers reduced motion */
  readonly disabled?: boolean;
}

function resolveMeltColor(
  phase: number,
  threshold: number,
  noiseValue: number,
): string | null {
  const isMagenta = Math.abs(phase - (threshold - 0.04)) < 0.12;
  const isCyan = Math.abs(phase - (threshold + 0.04)) < 0.12;

  if (isMagenta && isCyan) return "#ffffff";
  if (isMagenta) return "#ff1a8c";
  if (isCyan) return "#00f0ff";
  if (phase >= threshold) return noiseValue > 0.96 ? "#2e2a24" : "#161411";
  return null;
}

export function drawMeltFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  progress: number,
  delay: number,
  cell: number,
  tick: number,
) {
  const localSpan = 0.78;
  const lp = Math.max(0, Math.min(1, (progress - delay) / localSpan));
  if (lp <= 0 || lp >= 1) return;

  const isEntering = lp < 0.5;
  const phase = isEntering ? lp * 2 : (1 - lp) * 2;
  const cols = Math.max(1, Math.ceil(width / cell));
  const rows = Math.max(1, Math.ceil(height / cell));

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const sweep = isEntering ? c / cols : 1 - c / cols;
      const wave =
        Math.sin(r * 1.35 + tick * 0.65) * 0.16 +
        Math.sin(c * 0.9 - tick * 0.4) * 0.08;
      const hashSeed =
        Math.sin(c * 12.9898 + r * 78.233 + Math.floor(tick * 0.8) * 17.3) *
        43758.5453;
      const noiseValue = hashSeed - Math.floor(hashSeed);
      const threshold = sweep * 0.72 + wave + noiseValue * 0.22;

      const color = resolveMeltColor(phase, threshold, noiseValue);
      if (color) {
        ctx.fillStyle = color;
        ctx.fillRect(c * cell, r * cell, cell, cell);
      }
    }
  }
}

export default function PixelMeltOverlay({
  triggerKey,
  delay = 0,
  cell = 4,
  durationMs = 780,
  disabled = false,
}: PixelMeltOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const previousKeyRef = useRef<string>(triggerKey);

  useEffect(() => {
    if (previousKeyRef.current === triggerKey) {
      return;
    }
    previousKeyRef.current = triggerKey;

    if (disabled) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext("2d");
    } catch {
      return;
    }
    if (!ctx) return;

    const width = Math.max(1, Math.round(canvas.clientWidth || 120));
    const height = Math.max(1, Math.round(canvas.clientHeight || 20));
    canvas.width = width;
    canvas.height = height;

    let rafId = 0;
    const start = performance.now();

    const frame = (now: number) => {
      const p = Math.min(1, (now - start) / durationMs);
      ctx.clearRect(0, 0, width, height);

      if (p < 1) {
        drawMeltFrame(ctx, width, height, p, delay, cell, Math.floor(p * 24));
        rafId = requestAnimationFrame(frame);
      }
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, width, height);
    };
  }, [triggerKey, delay, cell, durationMs, disabled]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="pixel-melt-overlay"
      className="pointer-events-none absolute inset-0 z-30 h-full w-full"
    />
  );
}
