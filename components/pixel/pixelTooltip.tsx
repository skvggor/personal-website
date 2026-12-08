"use client";

import { PixelText as PharosPixelText } from "@skvggor/pharos";
import "@skvggor/pharos/styles.css";
import type { PixelThemeConfig } from "@/lib/pixel/palettes";
import PixelSpeechBubble from "./pixelSpeechBubble";

export interface PixelTooltipProps {
  readonly id?: string;
  readonly text: string;
  readonly theme: PixelThemeConfig;
  readonly visible: boolean;
  readonly className?: string;
}

export default function PixelTooltip({
  id,
  text,
  theme,
  visible,
  className = "",
}: PixelTooltipProps) {
  return (
    <div
      id={id}
      role="tooltip"
      aria-hidden={!visible}
      className={`pointer-events-none absolute bottom-full left-1/2 z-30 mb-3 -translate-x-1/2 select-none transition-[opacity,transform] duration-150 ease-out motion-reduce:transition-none ${
        visible ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0"
      } ${className}`.trim()}
    >
      <PixelSpeechBubble theme={theme}>
        <PharosPixelText
          text={text}
          pixelSize={1}
          gap={0.25}
          pixelShape="square"
          renderOff={false}
          color="currentColor"
          aria-hidden="true"
        />
        <span className="sr-only">{text}</span>
      </PixelSpeechBubble>
    </div>
  );
}
