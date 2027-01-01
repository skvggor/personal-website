"use client";

import type { ReactNode } from "react";

export interface HalftoneSpeechBubbleProps {
  readonly children: ReactNode;
  readonly size?: "sm" | "md";
  readonly className?: string;
}

const DOT_SHADOW_STYLE = {
  backgroundImage:
    "radial-gradient(circle, rgba(212, 196, 168, 0.55) 1.3px, transparent 1.5px)",
  backgroundSize: "5px 5px",
} as const;

export default function HalftoneSpeechBubble({
  children,
  size = "md",
  className = "",
}: HalftoneSpeechBubbleProps) {
  const isSmall = size === "sm";
  const paddingClass = isSmall
    ? "px-2.5 py-1 text-[11px]"
    : "px-4 py-2 text-xs";
  const shadowInsetClass = isSmall
    ? "top-[3px] right-[-4px] bottom-[-4px] left-[3px]"
    : "top-[5px] right-[-6px] bottom-[-6px] left-[5px]";
  const tailClass = isSmall
    ? "-bottom-[5px] h-2 w-2"
    : "-bottom-[6px] h-2.5 w-2.5";

  return (
    <div
      className={`relative inline-flex items-center justify-center whitespace-nowrap border-[1.5px] border-[#161411] bg-[#d4c4a8] font-medium uppercase tracking-[0.2em] text-[#161411] ${paddingClass} ${className}`.trim()}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -z-10 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:translate-y-0.5 ${shadowInsetClass}`}
        style={DOT_SHADOW_STYLE}
      />

      {children}

      <span
        aria-hidden="true"
        className={`pointer-events-none absolute left-1/2 -translate-x-1/2 rotate-45 border-r-[1.5px] border-b-[1.5px] border-[#161411] bg-[#d4c4a8] ${tailClass}`}
      />
    </div>
  );
}
