export const vertexShaderSource = /* glsl */ `
  attribute vec2 aPositionFrom;
  attribute vec2 aPositionTo;
  attribute vec3 aColorFrom;
  attribute vec3 aColorTo;
  attribute float aSeed;
  attribute vec2 aHoverPosition;
  attribute vec3 aHoverColor;

  uniform float uProgress;
  uniform float uTime;
  uniform float uFloatingAmplitude;
  uniform float uPointSize;
  uniform float uHover;
  uniform float uPhotoWeight;

  varying vec3 vColor;

  void main() {
    vec2 travel = aPositionTo - aPositionFrom;
    vec2 perpendicular = vec2(-travel.y, travel.x);
    float transitionArc = sin(uProgress * 3.14159265);
    vec2 basePosition = mix(aPositionFrom, aPositionTo, uProgress)
      + perpendicular * transitionArc * (aSeed - 0.5) * 0.22;

    vec2 position = mix(basePosition, aHoverPosition, uHover);

    float wavePhase = basePosition.x * 3.4 + basePosition.y * 3.4 + aSeed * 1.1;
    position.x += sin(uTime * 1.15 + wavePhase) * uFloatingAmplitude;
    position.y += cos(uTime * 0.95 + wavePhase * 1.15) * uFloatingAmplitude;

    float excursionActive = uPhotoWeight;
    float eligible = step(aSeed, 0.012);
    float excursionPhase = fract(uTime / 11.0 + aSeed * 80.0);
    float excursionBell = smoothstep(0.40, 0.5, excursionPhase)
      * (1.0 - smoothstep(0.5, 0.60, excursionPhase));
    vec2 outward = position / (length(position) + 0.0001);
    position += outward * excursionBell * 0.16 * eligible * excursionActive;

    gl_Position = vec4(position, 0.0, 1.0);
    float coverageScale = mix(1.55, 1.24, uPhotoWeight)
      * (1.0 + transitionArc * 0.15);
    gl_PointSize = uPointSize
      * coverageScale
      * (1.0 + excursionBell * 1.6 * eligible * excursionActive);

    vec3 baseColor = mix(aColorFrom, aColorTo, uProgress);
    vColor = mix(baseColor, aHoverColor, uHover);
  }
`;

export const fragmentShaderSource = /* glsl */ `
  precision mediump float;

  varying vec3 vColor;

  uniform float uFillRatio;

  void main() {
    vec2 centered = gl_PointCoord - vec2(0.5);
    float distanceFromCenter = length(centered);
    float radius = 0.5 * clamp(uFillRatio, 0.25, 1.0);
    if (distanceFromCenter > radius) {
      discard;
    }
    float alpha = 1.0 - smoothstep(radius * 0.55, radius, distanceFromCenter);
    gl_FragColor = vec4(vColor * alpha, alpha);
  }
`;
