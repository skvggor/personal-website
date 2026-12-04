export interface VertexKeyframe {
  radius: number;
  angleOffset: number;
}

export interface VertexTrack {
  from: VertexKeyframe;
  to: VertexKeyframe;
  startTime: number;
  duration: number;
}

export interface HexagonAnimationConfig {
  readonly minRadius: number;
  readonly maxRadius: number;
  readonly maxAngleOffset: number;
  readonly minDurationMs: number;
  readonly maxDurationMs: number;
}

export const DEFAULT_HEXAGON_CONFIG: HexagonAnimationConfig = {
  minRadius: 0.41,
  maxRadius: 0.5,
  maxAngleOffset: 0.16,
  minDurationMs: 1000,
  maxDurationMs: 2000,
};

const VERTEX_COUNT = 6;
const FULL_CIRCLE = Math.PI * 2;
const TOP_OFFSET = -Math.PI / 2;

export function smoothstep(progress: number): number {
  const clamped = Math.max(0, Math.min(1, progress));
  return clamped * clamped * (3 - 2 * clamped);
}

export function randomInRange(
  min: number,
  max: number,
  random: () => number = Math.random,
): number {
  return min + (max - min) * random();
}

export function createRandomKeyframe(
  config: HexagonAnimationConfig = DEFAULT_HEXAGON_CONFIG,
  random: () => number = Math.random,
): VertexKeyframe {
  return {
    radius: randomInRange(config.minRadius, config.maxRadius, random),
    angleOffset: randomInRange(
      -config.maxAngleOffset,
      config.maxAngleOffset,
      random,
    ),
  };
}

export function createInitialTracks(
  startTime: number,
  config: HexagonAnimationConfig = DEFAULT_HEXAGON_CONFIG,
  random: () => number = Math.random,
): VertexTrack[] {
  return Array.from({ length: VERTEX_COUNT }, () => ({
    from: createRandomKeyframe(config, random),
    to: createRandomKeyframe(config, random),
    startTime,
    duration: randomInRange(config.minDurationMs, config.maxDurationMs, random),
  }));
}

export function sampleVertexTrack(
  track: VertexTrack,
  now: number,
  config: HexagonAnimationConfig = DEFAULT_HEXAGON_CONFIG,
  random: () => number = Math.random,
): { keyframe: VertexKeyframe; track: VertexTrack } {
  let active = track;

  if (now >= active.startTime + active.duration) {
    active = {
      from: active.to,
      to: createRandomKeyframe(config, random),
      startTime: now,
      duration: randomInRange(
        config.minDurationMs,
        config.maxDurationMs,
        random,
      ),
    };
  }

  const elapsed = Math.max(0, now - active.startTime);
  const eased = smoothstep(elapsed / active.duration);

  return {
    keyframe: {
      radius:
        active.from.radius + (active.to.radius - active.from.radius) * eased,
      angleOffset:
        active.from.angleOffset +
        (active.to.angleOffset - active.from.angleOffset) * eased,
    },
    track: active,
  };
}

export interface VertexPoint {
  readonly x: number;
  readonly y: number;
}

export interface FacetLabelTransform {
  readonly x: number;
  readonly y: number;
  readonly angleDegrees: number;
}

export interface InnerParallaxTransform {
  readonly translateXPercent: number;
  readonly translateYPercent: number;
  readonly rotateXDegrees: number;
  readonly rotateYDegrees: number;
  readonly scale: number;
}

export function getHexagonPoints(
  keyframes: readonly VertexKeyframe[],
): VertexPoint[] {
  return keyframes.map((vertex, index) => {
    const baseAngle = TOP_OFFSET + (index * FULL_CIRCLE) / VERTEX_COUNT;
    const angle = baseAngle + vertex.angleOffset;
    return {
      x: 50 + Math.cos(angle) * vertex.radius * 100,
      y: 50 + Math.sin(angle) * vertex.radius * 100,
    };
  });
}

export function formatHexagonClipPath(
  keyframes: readonly VertexKeyframe[],
): string {
  const points = getHexagonPoints(keyframes).map(
    (point) => `${point.x.toFixed(2)}% ${point.y.toFixed(2)}%`,
  );

  return `polygon(${points.join(", ")})`;
}

export function formatHexagonSvgPoints(points: readonly VertexPoint[]): string {
  return points
    .map((point) => `${point.x.toFixed(2)},${point.y.toFixed(2)}`)
    .join(" ");
}

export function computeFacetLabelTransform(
  points: readonly VertexPoint[],
  startIndex = 3,
  endIndex = 2,
  outwardOffset = 5.4,
): FacetLabelTransform {
  const start = points[startIndex] ?? { x: 50, y: 98 };
  const end = points[endIndex] ?? { x: 91.57, y: 74 };

  const midX = (start.x + end.x) / 2;
  const midY = (start.y + end.y) / 2;
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const length = Math.hypot(dx, dy) || 1;

  let normalX = -dy / length;
  let normalY = dx / length;
  if (normalX * (midX - 50) + normalY * (midY - 50) < 0) {
    normalX = -normalX;
    normalY = -normalY;
  }

  let angleDegrees = (Math.atan2(dy, dx) * 180) / Math.PI;
  if (angleDegrees > 90) {
    angleDegrees -= 180;
  } else if (angleDegrees < -90) {
    angleDegrees += 180;
  }

  return {
    x: midX + normalX * outwardOffset,
    y: midY + normalY * outwardOffset,
    angleDegrees,
  };
}

export function computeInnerParallax(
  points: readonly VertexPoint[],
  timeMs: number,
): InnerParallaxTransform {
  const count = points.length || 1;
  let sumX = 0;
  let sumY = 0;
  for (const point of points) {
    sumX += point.x;
    sumY += point.y;
  }
  const offsetX = sumX / count - 50;
  const offsetY = sumY / count - 50;

  const driftX = Math.sin(timeMs * 0.0008) * 1.4;
  const driftY = Math.cos(timeMs * 0.00062) * 1.4;

  const translateXPercent = Math.max(
    -3.2,
    Math.min(3.2, -offsetX * 0.65 + driftX),
  );
  const translateYPercent = Math.max(
    -3.2,
    Math.min(3.2, -offsetY * 0.65 + driftY),
  );

  return {
    translateXPercent,
    translateYPercent,
    rotateXDegrees: -translateYPercent * 1.45,
    rotateYDegrees: translateXPercent * 1.45,
    scale: 1.09,
  };
}

export function formatInnerParallaxTransform(
  parallax: InnerParallaxTransform,
): string {
  return `perspective(650px) translate3d(${parallax.translateXPercent.toFixed(2)}%, ${parallax.translateYPercent.toFixed(2)}%, 0) rotateX(${parallax.rotateXDegrees.toFixed(2)}deg) rotateY(${parallax.rotateYDegrees.toFixed(2)}deg) scale(${parallax.scale.toFixed(2)})`;
}

export function getRegularHexagonKeyframes(radius = 0.48): VertexKeyframe[] {
  return Array.from({ length: VERTEX_COUNT }, () => ({
    radius,
    angleOffset: 0,
  }));
}

export function getRegularHexagonClipPath(radius = 0.48): string {
  return formatHexagonClipPath(getRegularHexagonKeyframes(radius));
}
