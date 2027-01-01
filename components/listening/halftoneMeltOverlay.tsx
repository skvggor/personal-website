"use client";

import { useEffect, useRef } from "react";

interface HalftoneMeltOverlayProps {
  readonly triggerKey: string;
  readonly delay?: number;
  readonly cell?: number;
  readonly durationMs?: number;
  readonly disabled?: boolean;
}

const SUMI_CREAM = "#d4c4a8";
const SUMI_DARK = "#161411";
const HEX_ROW_RATIO = 0.866;

export function drawHalftoneMeltFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  progress: number,
  delay: number,
  cell: number,
) {
  const localSpan = 0.78;
  const lp = Math.max(0, Math.min(1, (progress - delay) / localSpan));
  if (lp <= 0 || lp >= 1) {
    return;
  }

  const isEntering = lp < 0.5;
  const phase = isEntering ? lp * 2 : (1 - lp) * 2;
  const pitch = Math.max(3, cell);
  const rowStep = pitch * HEX_ROW_RATIO;
  const rows = Math.ceil(height / rowStep) + 1;
  const cols = Math.ceil(width / pitch) + 1;

  for (let r = 0; r < rows; r += 1) {
    const offsetX = (r % 2) * (pitch * 0.5);
    const cy = r * rowStep;

    for (let c = 0; c < cols; c += 1) {
      const cx = c * pitch + offsetX;
      const sweep = isEntering ? c / cols : 1 - c / cols;
      const wave = Math.sin(r * 0.9 + progress * 8) * 0.12;
      const threshold = sweep * 0.7 + wave + 0.08;
      const delta = phase - threshold;
      const cover = Math.max(0, Math.min(1, delta * 3.2));
      const crest = Math.max(0, 1 - Math.abs(delta + 0.06) / 0.18);

      if (crest > 0.1) {
        const radius = crest * pitch * 0.56;
        ctx.fillStyle = SUMI_CREAM;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      if (cover > 0.05) {
        const radius = cover * pitch * 0.62;
        ctx.fillStyle = SUMI_DARK;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

export default function HalftoneMeltOverlay({
  triggerKey,
  delay = 0,
  cell = 5,
  durationMs = 760,
  disabled = false,
}: HalftoneMeltOverlayProps) {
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
    if (!canvas) {
      return;
    }
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext("2d");
    } catch {
      return;
    }
    if (!ctx) {
      return;
    }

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
        drawHalftoneMeltFrame(ctx, width, height, p, delay, cell);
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
      data-testid="halftone-melt-overlay"
      className="pointer-events-none absolute inset-0 z-30 h-full w-full"
    />
  );
}
