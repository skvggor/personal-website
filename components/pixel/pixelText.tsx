import { renderBitmapText } from "@/lib/pixel/bitmapFont";

export interface PixelTextProps {
  readonly text: string;
  readonly pixelSize?: number;
  readonly spacing?: number;
  readonly color?: string;
  readonly decorative?: boolean;
  readonly className?: string;
  readonly svgClassName?: string;
}

export default function PixelText({
  text,
  pixelSize = 2,
  spacing = 1,
  color = "currentColor",
  decorative = false,
  className = "",
  svgClassName = "",
}: PixelTextProps) {
  const bitmap = renderBitmapText(text, spacing);
  const width = Math.max(1, bitmap.width) * pixelSize;
  const height = bitmap.height * pixelSize;

  return (
    <span className={`inline-flex items-center ${className}`}>
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${Math.max(1, bitmap.width)} ${bitmap.height}`}
        shapeRendering="crispEdges"
        aria-hidden="true"
        className={`block shrink-0 ${svgClassName}`.trim()}
      >
        {bitmap.pixels.map(([x, y]) => (
          <rect
            key={`${x}-${y}`}
            x={x}
            y={y}
            width={1}
            height={1}
            fill={color}
          />
        ))}
      </svg>
      {!decorative && <span className="sr-only">{text}</span>}
    </span>
  );
}
