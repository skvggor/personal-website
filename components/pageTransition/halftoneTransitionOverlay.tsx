"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

export interface HalftoneTransitionOverlayProps {
  readonly progress: number;
}

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform float uProgress;
  uniform float uTime;
  uniform vec2 uResolution;
  uniform float uCellSize;

  varying vec2 vUv;

  const float HEX_RADIUS = 0.57735027;
  const float SCREEN_ANGLE = 0.29670597; // 17 degrees

  mat2 rot2d(float a) {
    float c = cos(a);
    float s = sin(a);
    return mat2(c, -s, s, c);
  }

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float value = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 4; i++) {
      value += amp * noise(p);
      p = p * 2.03 + vec2(17.1, 31.7);
      amp *= 0.5;
    }
    return value;
  }

  float hexDot(vec2 p) {
    vec2 r = vec2(1.0, 1.7320508);
    vec2 h = r * 0.5;
    vec2 a = mod(p, r) - h;
    vec2 b = mod(p - h, r) - h;
    vec2 gv = dot(a, a) < dot(b, b) ? a : b;
    return clamp(length(gv) / HEX_RADIUS, 0.0, 1.0);
  }

  float waveField(vec2 uv, float phase) {
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 p = vec2(uv.x * aspect, uv.y);
    float n = fbm(p * 2.6 + vec2(0.0, phase * 0.55));
    float ripple = sin(p.x * 5.2 + phase * 1.9) * 0.09 + cos(p.y * 4.4 - phase * 1.2) * 0.05;
    return n * 0.72 + ripple;
  }

  float dotMask(vec2 px, float tone) {
    vec2 sc = (rot2d(SCREEN_ANGLE) * (px - uResolution * 0.5)) / max(uCellSize, 4.0);
    float d = hexDot(sc);
    float aa = max(fwidth(d) * 0.85, 0.04);
    return 1.0 - smoothstep(tone - aa, tone + aa, d);
  }

  void main() {
    float p = uProgress;
    if (p <= 0.001 || p >= 0.999) {
      discard;
    }

    vec3 darkBg = vec3(0.086, 0.078, 0.067); // #161411
    vec3 cream = vec3(0.831, 0.769, 0.659);  // #d4c4a8

    if (p >= 0.40 && p <= 0.60) {
      gl_FragColor = vec4(darkBg, 1.0);
      return;
    }

    float cover = smoothstep(0.0, 0.40, p) * (1.0 - smoothstep(0.60, 1.0, p));
    float sweep = mix(1.0 - vUv.y, vUv.y, step(0.5, p));
    float field = waveField(vUv, uTime) * 0.65 + sweep * 0.75;

    float threshold = mix(1.38, -0.68, cover);
    float bodyTone = clamp((field - threshold) * 1.45, 0.0, 1.0);
    float bodyCov = dotMask(gl_FragCoord.xy, bodyTone);

    float leadField = waveField(vUv + vec2(0.015, 0.01), uTime + 0.35) * 0.65 + sweep * 0.75;
    float edgeBand = clamp(1.0 - abs(leadField - (threshold - 0.14)) / 0.28, 0.0, 1.0);
    float creamCov = dotMask(gl_FragCoord.xy + vec2(2.0, -1.5), edgeBand * 0.88);

    vec3 color = mix(darkBg, cream, creamCov * (1.0 - bodyCov * 0.65));
    float alpha = max(bodyCov, creamCov);
    if (alpha < 0.01) {
      discard;
    }

    gl_FragColor = vec4(color, alpha);
  }
`;

export default function HalftoneTransitionOverlay({
  progress,
}: HalftoneTransitionOverlayProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const uniformsRef = useRef<{
    uProgress: { value: number };
    uTime: { value: number };
    uResolution: { value: THREE.Vector2 };
    uCellSize: { value: number };
  } | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 720;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const uniforms = {
      uProgress: { value: 0 },
      uTime: { value: 0.4 },
      uResolution: { value: new THREE.Vector2(w * dpr, h * dpr) },
      uCellSize: { value: 16 * dpr },
    };
    uniformsRef.current = uniforms;

    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms,
      transparent: true,
    });
    scene.add(new THREE.Mesh(geometry, material));

    let rafId = 0;
    const start = performance.now();

    const renderLoop = (now: number) => {
      uniforms.uTime.value = (now - start) / 1000;
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(renderLoop);
    };
    rafId = requestAnimationFrame(renderLoop);

    const handleResize = () => {
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      const nw = window.innerWidth || 1280;
      const nh = window.innerHeight || 720;
      renderer.setPixelRatio(nextDpr);
      renderer.setSize(nw, nh, false);
      uniforms.uResolution.value.set(nw * nextDpr, nh * nextDpr);
      uniforms.uCellSize.value = 16 * nextDpr;
    };
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      uniformsRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (uniformsRef.current) {
      uniformsRef.current.uProgress.value = progress;
    }
  }, [progress]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[100]"
    />
  );
}
