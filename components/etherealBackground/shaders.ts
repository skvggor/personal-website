export const etherealVertexShader = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const etherealFragmentShader = /* glsl */ `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
  #else
    precision mediump float;
  #endif

  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec2 uPointer;
  uniform float uPointerStrength;
  uniform float uSeed;
  uniform vec3 uBase;
  uniform vec3 uPrimary;
  uniform vec3 uSecondary;
  uniform vec3 uTertiary;
  uniform vec3 uHighlight;

  varying vec2 vUv;

  float hash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);

    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));

    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float value = 0.0;
    float amplitude = 0.5;
    mat2 rotation = mat2(0.80, 0.60, -0.60, 0.80);

    for (int i = 0; i < 4; i++) {
      value += amplitude * noise(p);
      p = rotation * p * 2.04 + vec2(1.7, 9.2);
      amplitude *= 0.5;
    }

    return value;
  }

  void main() {
    float minDimension = max(min(uResolution.x, uResolution.y), 1.0);
    vec2 centered = (gl_FragCoord.xy - 0.5 * uResolution) / minDimension;
    vec2 p = centered * 2.15 + vec2(uSeed * 0.13, uSeed * 0.07);

    vec2 pointerCentered = (uPointer - 0.5) * (uResolution / minDimension);
    vec2 delta = centered - pointerCentered;
    float distSq = dot(delta, delta);
    float ripple = exp(-distSq * 4.5) * uPointerStrength;
    vec2 swirl = vec2(-delta.y, delta.x) * ripple * 0.65;
    p += swirl;

    float t = uTime * 0.16;

    vec2 q = vec2(
      fbm(p + vec2(t * 0.7, -t * 0.5)),
      fbm(p + vec2(5.2, 1.3) + vec2(-t * 0.6, t * 0.45))
    );

    vec2 r = vec2(
      fbm(p + 3.1 * q + vec2(1.7, 9.2) + vec2(0.18 * t, -0.14 * t)),
      fbm(p + 3.1 * q + vec2(8.3, 2.8) + vec2(-0.15 * t, 0.21 * t))
    );

    float flow = fbm(p + 2.7 * r + vec2(0.08 * t, -0.06 * t));

    float drift = 0.5 + 0.5 * sin(uTime * 0.22 + uSeed);
    vec3 warmTone = mix(uPrimary, uHighlight, 0.22 * drift);
    vec3 coolTone = mix(uSecondary, uTertiary, 0.5 + 0.5 * cos(uTime * 0.17 + uSeed * 0.5));

    vec3 color = mix(uBase, coolTone, smoothstep(0.18, 0.74, flow));
    color = mix(color, warmTone, smoothstep(0.32, 0.88, clamp(length(q) * 0.85, 0.0, 1.0)));
    color = mix(color, uTertiary, smoothstep(0.38, 0.86, r.x) * 0.55);

    float crest = smoothstep(0.62, 0.94, flow * 0.65 + r.y * 0.5);
    color += uHighlight * crest * 0.28;

    float vignette = 1.0 - smoothstep(0.35, 1.45, length(centered));
    color *= mix(0.68, 1.06, vignette);

    float grain = (hash(gl_FragCoord.xy + fract(uTime) * 100.0) - 0.5) / 140.0;
    color = clamp(color + grain, 0.0, 1.0);

    gl_FragColor = vec4(color, 1.0);
  }
`;
