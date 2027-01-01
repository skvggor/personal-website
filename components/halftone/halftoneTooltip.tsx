"use client";

import HalftoneSpeechBubble from "./halftoneSpeechBubble";

export interface HalftoneTooltipProps {
  readonly id?: string;
  readonly text: string;
  readonly visible: boolean;
  readonly className?: string;
}

export default function HalftoneTooltip({
  id,
  text,
  visible,
  className = "",
}: HalftoneTooltipProps) {
  return (
    <div
      id={id}
      role="tooltip"
      aria-hidden={!visible}
      className={`pointer-events-none absolute bottom-full left-1/2 z-30 mb-3 -translate-x-1/2 transition-all duration-150 ${
        visible ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0"
      } ${className}`.trim()}
    >
      <HalftoneSpeechBubble size="sm">
        <span>{text}</span>
      </HalftoneSpeechBubble>
    </div>
  );
}
