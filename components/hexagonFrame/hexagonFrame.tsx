"use client";

import { type ReactNode, useEffect, useId, useRef } from "react";
import {
  computeFacetLabelTransform,
  computeInnerParallax,
  createInitialTracks,
  DEFAULT_HEXAGON_CONFIG,
  formatHexagonClipPath,
  formatHexagonSvgPoints,
  formatInnerParallaxTransform,
  getHexagonPoints,
  getRegularHexagonClipPath,
  getRegularHexagonKeyframes,
  type HexagonAnimationConfig,
  sampleVertexTrack,
  type VertexKeyframe,
} from "./geometry";

export interface HexagonHaloOptions {
  readonly visible: boolean;
  readonly glowColor: string;
  readonly ringColor: string;
  readonly label?: string;
}

export interface HexagonFrameProps {
  readonly children: ReactNode;
  readonly className?: string;
  readonly config?: HexagonAnimationConfig;
  readonly halo?: HexagonHaloOptions;
}

const STATIC_HEXAGON_KEYFRAMES = getRegularHexagonKeyframes();
const STATIC_HEXAGON_POINTS = getHexagonPoints(STATIC_HEXAGON_KEYFRAMES);
const STATIC_HEXAGON_CLIP_PATH = getRegularHexagonClipPath();
const STATIC_SVG_POINTS = formatHexagonSvgPoints(STATIC_HEXAGON_POINTS);
const STATIC_LABEL_TRANSFORM = computeFacetLabelTransform(
  STATIC_HEXAGON_POINTS,
);

function formatSvgTransform(
  x: number,
  y: number,
  angleDegrees: number,
): string {
  return `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${angleDegrees.toFixed(2)})`;
}

export default function HexagonFrame({
  children,
  className,
  config = DEFAULT_HEXAGON_CONFIG,
  halo,
}: HexagonFrameProps) {
  const containerReference = useRef<HTMLDivElement>(null);
  const innerContentReference = useRef<HTMLDivElement>(null);
  const glowPolygonReference = useRef<SVGPolygonElement>(null);
  const borderPolygonReference = useRef<SVGPolygonElement>(null);
  const pulsePolygonReference = useRef<SVGPolygonElement>(null);
  const facetLabelReference = useRef<SVGTextElement>(null);
  const glowFilterId = useId();
  const hasHalo = Boolean(halo);

  useEffect(() => {
    const element = containerReference.current;
    if (!element) {
      return;
    }

    const applyKeyframes = (
      keyframes: readonly VertexKeyframe[],
      now?: number,
    ) => {
      element.style.clipPath = formatHexagonClipPath(keyframes);
      const points = getHexagonPoints(keyframes);

      if (innerContentReference.current) {
        innerContentReference.current.style.transform =
          now === undefined
            ? "none"
            : formatInnerParallaxTransform(computeInnerParallax(points, now));
      }

      if (!hasHalo) {
        return;
      }

      const svgPoints = formatHexagonSvgPoints(points);
      glowPolygonReference.current?.setAttribute("points", svgPoints);
      borderPolygonReference.current?.setAttribute("points", svgPoints);
      pulsePolygonReference.current?.setAttribute("points", svgPoints);

      const labelTransform = computeFacetLabelTransform(points);
      facetLabelReference.current?.setAttribute(
        "transform",
        formatSvgTransform(
          labelTransform.x,
          labelTransform.y,
          labelTransform.angleDegrees,
        ),
      );
    };

    const reducedMotionQuery = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    );
    if (reducedMotionQuery?.matches) {
      applyKeyframes(STATIC_HEXAGON_KEYFRAMES);
      return;
    }

    const tracks = createInitialTracks(performance.now(), config);
    let animationFrameId = 0;

    const tick = (now: number) => {
      const nextKeyframes = tracks.map((track, index) => {
        const sampled = sampleVertexTrack(track, now, config);
        tracks[index] = sampled.track;
        return sampled.keyframe;
      });

      applyKeyframes(nextKeyframes, now);
      animationFrameId = window.requestAnimationFrame(tick);
    };

    animationFrameId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(animationFrameId);
    };
  }, [config, hasHalo]);

  if (!halo) {
    return (
      <div
        ref={containerReference}
        className={className}
        style={{ clipPath: STATIC_HEXAGON_CLIP_PATH }}
      >
        <div
          ref={innerContentReference}
          className="h-full w-full will-change-transform"
        >
          {children}
        </div>
      </div>
    );
  }

  return (
    <div className={`relative ${className ?? ""}`}>
      <svg
        viewBox="0 0 100 100"
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 h-full w-full overflow-visible transition-opacity duration-1000 ${
          halo.visible ? "opacity-100" : "opacity-0"
        }`}
      >
        <defs>
          <filter
            id={glowFilterId}
            x="-30%"
            y="-30%"
            width="160%"
            height="160%"
          >
            <feGaussianBlur stdDeviation="3.4" />
          </filter>
        </defs>
        <polygon
          ref={glowPolygonReference}
          points={STATIC_SVG_POINTS}
          fill="none"
          stroke={halo.glowColor}
          strokeWidth="3.2"
          strokeLinejoin="round"
          filter={`url(#${glowFilterId})`}
          className="opacity-65 transition-opacity duration-500 group-hover:opacity-100"
        />
        <polygon
          ref={pulsePolygonReference}
          points={STATIC_SVG_POINTS}
          fill="none"
          stroke={halo.ringColor}
          strokeWidth="0.45"
          strokeLinejoin="round"
          className={halo.visible ? "animate-portal-pulse" : ""}
          style={{ transformOrigin: "50px 50px" }}
        />
        <polygon
          ref={borderPolygonReference}
          points={STATIC_SVG_POINTS}
          fill="none"
          stroke={halo.ringColor}
          strokeWidth="0.35"
          strokeLinejoin="round"
          className="opacity-45 transition-opacity duration-500 group-hover:opacity-90"
        />
        {halo.label ? (
          <text
            ref={facetLabelReference}
            transform={formatSvgTransform(
              STATIC_LABEL_TRANSFORM.x,
              STATIC_LABEL_TRANSFORM.y,
              STATIC_LABEL_TRANSFORM.angleDegrees,
            )}
            textAnchor="middle"
            dominantBaseline="central"
            fill={halo.ringColor}
            fontSize="3.1"
            letterSpacing="0.34em"
            className="animate-cue-breathe uppercase transition-opacity duration-500 group-hover:opacity-100"
            style={{ fontFamily: "var(--font-shippori), serif" }}
          >
            {halo.label}
          </text>
        ) : null}
      </svg>
      <div
        ref={containerReference}
        className="relative h-full w-full"
        style={{ clipPath: STATIC_HEXAGON_CLIP_PATH }}
      >
        <div
          ref={innerContentReference}
          className="h-full w-full will-change-transform"
        >
          {children}
        </div>
      </div>
    </div>
  );
}
