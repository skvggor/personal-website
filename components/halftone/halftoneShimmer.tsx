export interface HalftoneShimmerProps {
  readonly className?: string;
}

export default function HalftoneShimmer({
  className = "",
}: HalftoneShimmerProps) {
  return (
    <span
      aria-hidden="true"
      data-testid="halftone-shimmer"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`.trim()}
    >
      <span className="halftone-dots-base absolute -inset-24 rotate-[17deg]" />
      <span className="halftone-shimmer-mask animate-halftone-shimmer absolute inset-0">
        <span className="halftone-dots-crest absolute -inset-24 rotate-[17deg]" />
      </span>
    </span>
  );
}
