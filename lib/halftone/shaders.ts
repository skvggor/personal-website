export const HALFTONE_VERTEX_SHADER = /* glsl */ `
uniform sampler2D uDepthMap;
uniform sampler2D uMaskMap;
uniform float uDepthStrength;

varying vec2 vUv;
varying vec3 vViewPosition;
varying float vDepth;
varying vec3 vBasisX;
varying vec3 vBasisY;
varying vec3 vBasisZ;

void main() {
  vUv = uv;

  float mask = texture2D(uMaskMap, uv).r;
  float depth = texture2D(uDepthMap, uv).r;
  float maskedDepth = depth * smoothstep(0.02, 0.25, mask);
  vDepth = maskedDepth;

  vec3 displaced = position;
  displaced.z += (maskedDepth - 0.35) * uDepthStrength;

  vBasisX = normalize(normalMatrix * vec3(1.0, 0.0, 0.0));
  vBasisY = normalize(normalMatrix * vec3(0.0, 1.0, 0.0));
  vBasisZ = normalize(normalMatrix * vec3(0.0, 0.0, 1.0));

  vec4 mvPosition = modelViewMatrix * vec4(displaced, 1.0);
  vViewPosition = -mvPosition.xyz;

  gl_Position = projectionMatrix * mvPosition;
}
`;

export const HALFTONE_FRAGMENT_SHADER = /* glsl */ `
precision highp float;

uniform sampler2D uColorMap;
uniform sampler2D uDepthMap;
uniform sampler2D uMaskMap;
uniform vec2 uResolution;
uniform vec2 uTexelSize;
uniform float uDepthStrength;
uniform float uLightMix;
uniform float uCellSize;
uniform float uAngleRad;
uniform float uContrast;
uniform float uBrightness;
uniform float uWaveAmp;
uniform float uWaveFreq;
uniform float uTime;
uniform int uStyleIndex;
uniform int uViewMode;
uniform float uInvertTone;
uniform vec3 uLightDir;
uniform vec3 uInkColor;
uniform vec3 uBgColor;

varying vec2 vUv;
varying vec3 vViewPosition;
varying float vDepth;
varying vec3 vBasisX;
varying vec3 vBasisY;
varying vec3 vBasisZ;

const float PI = 3.14159265359;
const float TWO_PI = 6.28318530718;
const float SQRT2_HALF = 0.70710678118;
const float HEX_RADIUS = 0.57735026919;

mat2 rot2d(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}

float lineScreen(float coord) {
  return abs(fract(coord) - 0.5) * 2.0;
}

float squareDotScreen(vec2 p) {
  vec2 cell = fract(p) - 0.5;
  return clamp(length(cell) / SQRT2_HALF, 0.0, 1.0);
}

float hexDotScreen(vec2 p) {
  vec2 r = vec2(1.0, 1.7320508);
  vec2 h = r * 0.5;
  vec2 a = mod(p, r) - h;
  vec2 b = mod(p - h, r) - h;
  vec2 gv = dot(a, a) < dot(b, b) ? a : b;
  return clamp(length(gv) / HEX_RADIUS, 0.0, 1.0);
}

float triWave(float t) {
  return abs(fract(t) - 0.5) * 4.0 - 1.0;
}

float sampleScreenValue(vec2 p, int style, float waveAmp, float waveFreq, float phase) {
  if (style == 0) {
    return squareDotScreen(p);
  }
  if (style == 1) {
    return lineScreen(p.x);
  }
  if (style == 2) {
    return lineScreen(p.y);
  }
  if (style == 3) {
    return lineScreen((p.y - p.x) * SQRT2_HALF);
  }
  if (style == 4) {
    return lineScreen((p.x + p.y) * SQRT2_HALF);
  }
  if (style == 5) {
    return squareDotScreen(rot2d(0.78539816339) * p);
  }
  if (style == 6) {
    return hexDotScreen(p);
  }
  if (style == 7) {
    return hexDotScreen(vec2(p.y, -p.x));
  }
  if (style == 8) {
    return hexDotScreen(rot2d(0.39269908169) * p);
  }
  if (style == 9) {
    return hexDotScreen(rot2d(-0.39269908169) * p);
  }
  if (style == 10) {
    return lineScreen(p.y + waveAmp * triWave(p.x * waveFreq + phase * 0.08));
  }
  if (style == 11) {
    return lineScreen(p.x + waveAmp * triWave(p.y * waveFreq + phase * 0.08));
  }
  if (style == 12) {
    vec2 q = rot2d(-0.48869219) * p;
    float warp = waveAmp * (
      0.65 * sin(q.x * waveFreq * 1.9 + sin(q.y * waveFreq * 1.35 + phase) * 1.5) +
      0.35 * cos(q.y * waveFreq * 2.2 - q.x * waveFreq * 1.1 + phase * 0.7)
    );
    return lineScreen(q.y + warp);
  }
  if (style == 13) {
    vec2 wp = p + waveAmp * vec2(
      0.55 * sin(p.y * waveFreq * 1.85 + phase) + 0.25 * cos(p.x * waveFreq * 1.25 - p.y * waveFreq),
      0.55 * cos(p.x * waveFreq * 1.75 + phase * 0.8) + 0.25 * sin(p.y * waveFreq * 1.35 + p.x * waveFreq * 0.9)
    );
    return hexDotScreen(wp);
  }
  if (style == 14) {
    return lineScreen(p.y + waveAmp * sin(p.x * waveFreq * TWO_PI + phase));
  }
  vec2 rp = p * waveFreq * 1.35;
  float r1 = sin(length(rp - vec2(1.4, 0.8)) * 2.35 - phase);
  float r2 = cos(length(rp + vec2(1.15, -1.2)) * 2.05 + phase * 0.75);
  float ripple = 0.5 + 0.5 * (0.55 * r1 + 0.45 * r2);
  float baseDot = hexDotScreen(p + 0.24 * waveAmp * vec2(r1, r2));
  return clamp(baseDot + (ripple - 0.5) * 0.52 * waveAmp, 0.0, 1.0);
}

vec3 computeReliefNormal(vec2 uv) {
  float stepX = uTexelSize.x * 2.0;
  float stepY = uTexelSize.y * 2.0;

  float dL = texture2D(uDepthMap, uv - vec2(stepX, 0.0)).r;
  float dR = texture2D(uDepthMap, uv + vec2(stepX, 0.0)).r;
  float dD = texture2D(uDepthMap, uv - vec2(0.0, stepY)).r;
  float dU = texture2D(uDepthMap, uv + vec2(0.0, stepY)).r;

  float scale = max(uDepthStrength, 0.001) * 1.9;
  float dx = (dR - dL) * scale;
  float dy = (dU - dD) * scale;

  vec3 localNormal = normalize(vec3(-dx, -dy, 0.14));
  return normalize(
    vBasisX * localNormal.x +
    vBasisY * localNormal.y +
    vBasisZ * localNormal.z
  );
}

void main() {
  float mask = texture2D(uMaskMap, vUv).r;
  if (mask < 0.45) {
    discard;
  }

  vec3 photoColor = texture2D(uColorMap, vUv).rgb;
  float photoLum = dot(photoColor, vec3(0.2126, 0.7152, 0.0722));

  vec3 N = computeReliefNormal(vUv);
  vec3 L = normalize(uLightDir);
  vec3 V = normalize(vViewPosition);
  vec3 H = normalize(L + V);

  float diffuse = max(dot(N, L), 0.0);
  float hemi = 0.5 + 0.5 * N.y;
  float rim = pow(1.0 - max(dot(N, V), 0.0), 2.4) * 0.28;
  float spec = pow(max(dot(N, H), 0.0), 22.0) * 0.18;
  float sculptLight = clamp(0.18 + diffuse * 0.74 + hemi * 0.12 + rim + spec, 0.0, 1.0);

  if (uViewMode == 3) {
    vec3 depthColor = mix(uBgColor, uInkColor, vDepth);
    gl_FragColor = vec4(depthColor, 1.0);
    return;
  }

  if (uViewMode == 1) {
    vec3 clayColor = mix(uBgColor, uInkColor, sculptLight);
    gl_FragColor = vec4(clayColor, 1.0);
    return;
  }

  if (uViewMode == 2) {
    vec3 litPhoto = photoColor * mix(1.0, 0.45 + sculptLight * 0.95, uLightMix);
    gl_FragColor = vec4(litPhoto, 1.0);
    return;
  }

  float modulatedLum = mix(photoLum, photoLum * (0.45 + sculptLight * 0.95) * 0.78 + sculptLight * 0.22, uLightMix);
  float adjusted = clamp((modulatedLum - 0.5) * uContrast + 0.5 + uBrightness, 0.0, 1.0);
  float tone = mix(1.0 - adjusted, adjusted, uInvertTone);

  vec2 centeredPx = gl_FragCoord.xy - uResolution * 0.5;
  vec2 screenCoords = (rot2d(uAngleRad) * centeredPx) / max(uCellSize, 2.0);
  float screenVal = sampleScreenValue(screenCoords, uStyleIndex, uWaveAmp, uWaveFreq, uTime);

  float aa = max(fwidth(screenVal) * 0.85, 0.035);
  float inkCoverage = 1.0 - smoothstep(tone - aa, tone + aa, screenVal);
  vec3 finalColor = mix(uBgColor, uInkColor, inkCoverage);

  gl_FragColor = vec4(finalColor, 1.0);
}
`;
