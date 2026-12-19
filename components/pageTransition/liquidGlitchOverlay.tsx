"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

export interface LiquidGlitchOverlayProps {
  /** 0..1 progress across the full curtain transition */
  readonly progress: number;
}

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

/**
 * Full-screen liquid ink & chromatic glitch curtain inspired by the
 * magenta / cyan / white overlapping wave aesthetic on dark film grain.
 *
 * - 0.00 -> 0.40: waves melt in until the screen is 100% opaque #161411
 * - 0.40 -> 0.60: opaque hold while route/language swaps safely underneath
 * - 0.60 -> 1.00: waves dissolve away revealing the new crisp page
 */
const FRAGMENT_SHADER = `
  precision highp float;

  uniform float uProgress;
  uniform float uTime;
  uniform vec2 uResolution;

  varying vec2 vUv;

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

  float meltEdge(vec2 uv, float phase) {
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 p = vec2(uv.x * aspect, uv.y);
    float n = fbm(p * 3.2 + vec2(0.0, phase * 0.65));
    float wave = sin(p.x * 6.5 + phase * 2.2) * 0.08 + sin(p.x * 13.0 - phase * 1.4) * 0.03;
    return n * 0.72 + wave;
  }

  void main() {
    float p = uProgress;
    float t = uTime;

    // Snap coordinates to a crisp pixel grid to match the site's pixel-art aesthetic
    float pixelSize = 10.0;
    vec2 gridCount = max(uResolution / pixelSize, vec2(1.0));
    vec2 pUv = (floor(vUv * gridCount) + 0.5) / gridCount;

    // 0 -> 1 covering, stays 1 during hold (0.40..0.60), 1 -> 0 revealing
    float cover = smoothstep(0.0, 0.40, p) * (1.0 - smoothstep(0.60, 1.0, p));

    // Slightly offset edge field per channel for magenta / cyan / white liquid ribbons
    float sweep = mix(1.0 - pUv.y, pUv.y, step(0.5, p));
    float baseField = meltEdge(pUv, t) + sweep * 0.65;

    float mField = meltEdge(pUv + vec2(0.022, 0.008), t + 0.0) + sweep * 0.65;
    float cField = meltEdge(pUv - vec2(0.022, 0.008), t + 1.8) + sweep * 0.65;

    // Scale threshold so cover=0 is 100% transparent and cover=1 is 100% opaque
    float threshold = mix(1.55, -0.35, cover);

    // Crisp stepped pixel blocks for the dark charcoal base curtain
    float bodyAlpha = step(threshold, baseField);

    // Crisp pixelated liquid ribbons hugging the advancing/receding edge
    float ribbonWidth = 0.14;
    float mRibbon = step(threshold - ribbonWidth, mField)
                  * (1.0 - step(threshold + ribbonWidth * 1.15, mField));
    float cRibbon = step(threshold - ribbonWidth, cField)
                  * (1.0 - step(threshold + ribbonWidth * 1.15, cField));

    // Stepped glitch slice offset on the ribbons
    float tear = step(0.86, noise(vec2(floor(pUv.y * 22.0), floor(t * 14.0))));
    float glitchBoost = tear * 0.35 * sin(cover * 3.14159);

    vec3 darkBg = vec3(0.086, 0.078, 0.067);
    vec3 magenta = vec3(1.0, 0.10, 0.56);
    vec3 cyan = vec3(0.0, 0.94, 1.0);
    vec3 white = vec3(1.0, 1.0, 1.0);

    vec3 color = darkBg;
    color = mix(color, magenta, clamp(mRibbon * (0.9 + glitchBoost), 0.0, 1.0));
    color = max(color, mix(darkBg, cyan, clamp(cRibbon * (0.9 + glitchBoost), 0.0, 1.0)));

    // Overlapping magenta + cyan pops bright pure white
    float overlap = min(mRibbon, cRibbon);
    color = mix(color, white, clamp(overlap * 1.65, 0.0, 1.0));

    // Pixelated film grain + dust specks aligned to the same block grid
    float grain = (hash(pUv * gridCount + fract(t * 15.3)) - 0.5) * 0.08;
    float speck = step(0.9965, hash(floor(pUv * gridCount) + floor(t * 7.0))) * 0.22;
    color += vec3(grain + speck) * max(bodyAlpha, max(mRibbon, cRibbon));

    float alpha = clamp(max(bodyAlpha, max(mRibbon, cRibbon)), 0.0, 1.0);

    // Guarantee 100% solid opaque cover during hold phase so old page never leaks through
    if (p >= 0.40 && p <= 0.60) {
      alpha = 1.0;
    }

    gl_FragColor = vec4(clamp(color, 0.0, 1.0), alpha);
  }
`;

export default function LiquidGlitchOverlay({
  progress,
}: LiquidGlitchOverlayProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const uniformsRef = useRef<{
    uProgress: { value: number };
    uTime: { value: number };
    uResolution: { value: THREE.Vector2 };
  } | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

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

    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 720;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const uniforms = {
      uProgress: { value: 0 },
      uTime: { value: 0.4 },
      uResolution: { value: new THREE.Vector2(w, h) },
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
      const nw = window.innerWidth || 1280;
      const nh = window.innerHeight || 720;
      renderer.setSize(nw, nh);
      uniforms.uResolution.value.set(nw, nh);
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
