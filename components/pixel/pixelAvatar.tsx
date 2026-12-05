"use client";

import { useEffect, useRef, useState } from "react";
import {
  applyPixelStyle,
  bayerThreshold4,
  type PixelFrameShape,
  type PixelStyle,
} from "@/lib/pixel/dither";
import type { PixelThemeConfig } from "@/lib/pixel/palettes";

export interface PixelAvatarProps {
  readonly src: string;
  readonly alt: string;
  readonly gridSize: number;
  readonly styleMode: PixelStyle;
  readonly shape: PixelFrameShape;
  readonly theme: PixelThemeConfig;
  readonly showBorder?: boolean;
  readonly interactive?: boolean;
  readonly animateReveal?: boolean;
  readonly className?: string;
}

interface HoverCell {
  readonly x: number;
  readonly y: number;
}

const REVEAL_DURATION_MS = 720;

function drawSquareCover(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  size: number,
): void {
  const sourceWidth = image.naturalWidth || image.width;
  const sourceHeight = image.naturalHeight || image.height;
  if (sourceWidth <= 0 || sourceHeight <= 0) {
    return;
  }

  const side = Math.min(sourceWidth, sourceHeight);
  const sx = (sourceWidth - side) / 2;
  const sy = (sourceHeight - side) / 2;

  ctx.clearRect(0, 0, size, size);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, sx, sy, side, side, 0, 0, size, size);
}

function isPixelRevealed(
  x: number,
  y: number,
  gridSize: number,
  progress: number,
): boolean {
  if (progress >= 1) {
    return true;
  }
  const threshold = bayerThreshold4(x, y);
  const rowBias = (y / gridSize) * 0.35;
  return progress * 1.35 >= threshold + rowBias;
}

function computeHoverLift(
  x: number,
  y: number,
  hover: HoverCell | null,
  radiusSq: number,
): number {
  if (!hover) {
    return 0;
  }
  const dx = x - hover.x;
  const dy = y - hover.y;
  const distSq = dx * dx + dy * dy;
  if (distSq > radiusSq) {
    return 0;
  }
  return (1 - distSq / radiusSq) * 26;
}

function paintAvatarFrame(
  ctx: CanvasRenderingContext2D,
  processed: Uint8ClampedArray,
  gridSize: number,
  progress: number,
  hover: HoverCell | null,
): void {
  const frame = ctx.createImageData(gridSize, gridSize);
  const out = frame.data;
  const radiusSq = Math.max(9, Math.round(gridSize * 0.14) ** 2);

  for (let y = 0; y < gridSize; y += 1) {
    for (let x = 0; x < gridSize; x += 1) {
      const offset = (y * gridSize + x) * 4;
      const alpha = processed[offset + 3];
      if (alpha === 0 || !isPixelRevealed(x, y, gridSize, progress)) {
        continue;
      }

      const lift = computeHoverLift(x, y, hover, radiusSq);
      out[offset] = Math.min(255, Math.round(processed[offset] + lift));
      out[offset + 1] = Math.min(255, Math.round(processed[offset + 1] + lift));
      out[offset + 2] = Math.min(255, Math.round(processed[offset + 2] + lift));
      out[offset + 3] = alpha;
    }
  }

  ctx.putImageData(frame, 0, 0);
}

export default function PixelAvatar({
  src,
  alt,
  gridSize,
  styleMode,
  shape,
  theme,
  showBorder = true,
  interactive = true,
  animateReveal = true,
  className = "",
}: PixelAvatarProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const processedRef = useRef<Uint8ClampedArray | null>(null);
  const hoverCellRef = useRef<HoverCell | null>(null);
  const [loadedImage, setLoadedImage] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    let active = true;
    const image = new Image();
    image.decoding = "async";
    image.onload = () => {
      if (active) {
        setLoadedImage(image);
      }
    };
    image.src = src;

    return () => {
      active = false;
    };
  }, [src]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !loadedImage) {
      return;
    }

    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) {
      return;
    }

    canvas.width = gridSize;
    canvas.height = gridSize;

    const offscreen = document.createElement("canvas");
    offscreen.width = gridSize;
    offscreen.height = gridSize;
    const offCtx = offscreen.getContext("2d", { willReadFrequently: true });
    if (!offCtx) {
      return;
    }

    drawSquareCover(offCtx, loadedImage, gridSize);
    const sampled = offCtx.getImageData(0, 0, gridSize, gridSize);
    const processed = applyPixelStyle(sampled.data, gridSize, gridSize, {
      style: styleMode,
      shape,
      theme,
      showBorder,
    });
    processedRef.current = processed;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const activeHover = () => (interactive ? hoverCellRef.current : null);

    if (!animateReveal || prefersReducedMotion) {
      paintAvatarFrame(ctx, processed, gridSize, 1, activeHover());
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / REVEAL_DURATION_MS);
      paintAvatarFrame(ctx, processed, gridSize, progress, activeHover());
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [
    loadedImage,
    gridSize,
    styleMode,
    shape,
    theme,
    showBorder,
    animateReveal,
    interactive,
  ]);

  const repaintInteractive = () => {
    const canvas = canvasRef.current;
    const processed = processedRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx || !processed) {
      return;
    }
    paintAvatarFrame(
      ctx,
      processed,
      gridSize,
      1,
      interactive ? hoverCellRef.current : null,
    );
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!interactive) {
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }
    const x = Math.floor(((event.clientX - rect.left) / rect.width) * gridSize);
    const y = Math.floor(((event.clientY - rect.top) / rect.height) * gridSize);
    const prev = hoverCellRef.current;
    if (prev?.x === x && prev.y === y) {
      return;
    }
    hoverCellRef.current = { x, y };
    repaintInteractive();
  };

  const handlePointerLeave = () => {
    if (!interactive || !hoverCellRef.current) {
      return;
    }
    hoverCellRef.current = null;
    repaintInteractive();
  };

  return (
    <canvas
      ref={canvasRef}
      aria-label={alt}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`block h-full w-full ${className}`}
      style={{ imageRendering: "pixelated" }}
    />
  );
}
