"use client";

import { type ReactNode, useEffect, useRef } from "react";
import {
  createInitialTracks,
  DEFAULT_HEXAGON_CONFIG,
  formatHexagonClipPath,
  getRegularHexagonClipPath,
  type HexagonAnimationConfig,
  sampleVertexTrack,
} from "./geometry";

export interface HexagonFrameProps {
  readonly children: ReactNode;
  readonly className?: string;
  readonly config?: HexagonAnimationConfig;
}

const STATIC_HEXAGON_CLIP_PATH = getRegularHexagonClipPath();

export default function HexagonFrame({
  children,
  className,
  config = DEFAULT_HEXAGON_CONFIG,
}: HexagonFrameProps) {
  const containerReference = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = containerReference.current;
    if (!element) {
      return;
    }

    const reducedMotionQuery = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    );
    if (reducedMotionQuery?.matches) {
      element.style.clipPath = STATIC_HEXAGON_CLIP_PATH;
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

      element.style.clipPath = formatHexagonClipPath(nextKeyframes);
      animationFrameId = window.requestAnimationFrame(tick);
    };

    animationFrameId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(animationFrameId);
    };
  }, [config]);

  return (
    <div
      ref={containerReference}
      className={className}
      style={{ clipPath: STATIC_HEXAGON_CLIP_PATH }}
    >
      {children}
    </div>
  );
}
