"use client";

import type { ReactNode } from "react";
import { type PixelThemeConfig, rgbToCss } from "@/lib/pixel/palettes";

export interface PixelSpeechBubbleProps {
  readonly theme: PixelThemeConfig;
  readonly children: ReactNode;
  readonly pixelUnit?: number;
  readonly tailDirection?: "down" | "up";
  readonly padding?: string;
  readonly className?: string;
}

export default function PixelSpeechBubble({
  theme,
  children,
  pixelUnit = 2,
  tailDirection = "down",
  padding = "2px 8px 1px",
  className = "",
}: PixelSpeechBubbleProps) {
  const fillColor = rgbToCss(theme.paper);
  const inkColor = rgbToCss(theme.ink);
  const shadowColor = `rgba(${theme.ink[0]}, ${theme.ink[1]}, ${theme.ink[2]}, 0.28)`;
  const unit = pixelUnit;
  const tailOffset = -(unit * 4);

  return (
    <div
      className={`relative inline-flex items-center justify-center whitespace-nowrap ${className}`.trim()}
      style={{
        backgroundColor: fillColor,
        color: inkColor,
        padding,
        boxShadow: [
          `0 -${unit}px 0 0 ${inkColor}`,
          `0 ${unit}px 0 0 ${inkColor}`,
          `-${unit}px 0 0 0 ${inkColor}`,
          `${unit}px 0 0 0 ${inkColor}`,
          `${unit * 2}px ${unit}px 0 0 ${shadowColor}`,
          `${unit}px ${unit * 2}px 0 0 ${shadowColor}`,
        ].join(", "),
      }}
    >
      {children}

      <svg
        width={unit * 7}
        height={unit * 4}
        viewBox="0 0 7 4"
        shapeRendering="crispEdges"
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 block"
        style={
          tailDirection === "down"
            ? { bottom: tailOffset, transform: "translateX(-50%)" }
            : { top: tailOffset, transform: "translateX(-50%) scaleY(-1)" }
        }
      >
        <rect
          x={0}
          y={0}
          width={1}
          height={1}
          fill={inkColor}
        />
        <rect
          x={1}
          y={0}
          width={5}
          height={1}
          fill={fillColor}
        />
        <rect
          x={6}
          y={0}
          width={1}
          height={1}
          fill={inkColor}
        />
        <rect
          x={1}
          y={1}
          width={1}
          height={1}
          fill={inkColor}
        />
        <rect
          x={2}
          y={1}
          width={3}
          height={1}
          fill={fillColor}
        />
        <rect
          x={5}
          y={1}
          width={1}
          height={1}
          fill={inkColor}
        />
        <rect
          x={2}
          y={2}
          width={1}
          height={1}
          fill={inkColor}
        />
        <rect
          x={3}
          y={2}
          width={1}
          height={1}
          fill={fillColor}
        />
        <rect
          x={4}
          y={2}
          width={1}
          height={1}
          fill={inkColor}
        />
        <rect
          x={3}
          y={3}
          width={1}
          height={1}
          fill={inkColor}
        />
      </svg>
    </div>
  );
}
