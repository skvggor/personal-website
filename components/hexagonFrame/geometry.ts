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
  minDurationMs: 2200,
  maxDurationMs: 4200,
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

export function formatHexagonClipPath(
  keyframes: readonly VertexKeyframe[],
): string {
  const points = keyframes.map((vertex, index) => {
    const baseAngle = TOP_OFFSET + (index * FULL_CIRCLE) / VERTEX_COUNT;
    const angle = baseAngle + vertex.angleOffset;
    const x = 50 + Math.cos(angle) * vertex.radius * 100;
    const y = 50 + Math.sin(angle) * vertex.radius * 100;
    return `${x.toFixed(2)}% ${y.toFixed(2)}%`;
  });

  return `polygon(${points.join(", ")})`;
}

export function getRegularHexagonClipPath(radius = 0.48): string {
  const regularKeyframes: VertexKeyframe[] = Array.from(
    { length: VERTEX_COUNT },
    () => ({ radius, angleOffset: 0 }),
  );
  return formatHexagonClipPath(regularKeyframes);
}
