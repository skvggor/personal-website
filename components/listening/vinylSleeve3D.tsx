"use client";

import { DiscIcon } from "@phosphor-icons/react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import CoverArtImage, {
  DEFAULT_COVER_ART,
} from "@/components/listening/coverArtImage";
import { useTranslation } from "@/lib/i18n/context";

export interface VinylSleeve3DProps {
  readonly src: string;
  readonly previewSrc?: string;
  readonly alt: string;
  readonly shouldReduceMotion: boolean;
  readonly className?: string;
}

export function resolveSameOriginTextureUrl(src: string): string {
  if (!src) {
    return DEFAULT_COVER_ART;
  }

  if (
    src.startsWith("/") ||
    src.startsWith("data:") ||
    src.startsWith("blob:")
  ) {
    return src;
  }

  return `/_next/image?url=${encodeURIComponent(src)}&w=640&q=75`;
}

function createSmoothSleeveBumpCanvas() {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (!ctx) return canvas;

  ctx.fillStyle = "rgb(128, 128, 128)";
  ctx.fillRect(0, 0, size, size);

  const spineGrad = ctx.createLinearGradient(8, 0, 34, 0);
  spineGrad.addColorStop(0, "rgb(128, 128, 128)");
  spineGrad.addColorStop(0.38, "rgb(92, 92, 92)");
  spineGrad.addColorStop(0.72, "rgb(142, 142, 142)");
  spineGrad.addColorStop(1, "rgb(128, 128, 128)");
  ctx.fillStyle = spineGrad;
  ctx.fillRect(8, 0, 26, size);

  const topGrad = ctx.createLinearGradient(0, 0, 0, 14);
  topGrad.addColorStop(0, "rgb(144, 144, 144)");
  topGrad.addColorStop(1, "rgb(128, 128, 128)");
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, size, 14);

  const bottomGrad = ctx.createLinearGradient(0, size - 14, 0, size);
  bottomGrad.addColorStop(0, "rgb(128, 128, 128)");
  bottomGrad.addColorStop(1, "rgb(144, 144, 144)");
  ctx.fillStyle = bottomGrad;
  ctx.fillRect(0, size - 14, size, 14);

  const half = size / 2;
  const ringGrad = ctx.createRadialGradient(
    half,
    half,
    size * 0.405,
    half,
    half,
    size * 0.475,
  );
  ringGrad.addColorStop(0, "rgba(128, 128, 128, 0)");
  ringGrad.addColorStop(0.5, "rgba(150, 150, 150, 0.35)");
  ringGrad.addColorStop(1, "rgba(128, 128, 128, 0)");
  ctx.fillStyle = ringGrad;
  ctx.fillRect(0, 0, size, size);

  return canvas;
}

function createSleeveOpeningEdgeCanvas() {
  const width = 64;
  const height = 256;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  if (!ctx) return canvas;

  ctx.fillStyle = "#2d2621";
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "#0b0908";
  ctx.fillRect(18, 0, width - 36, height);

  ctx.fillStyle = "rgba(240, 224, 200, 0.14)";
  ctx.fillRect(15, 0, 3, height);
  ctx.fillRect(width - 18, 0, 3, height);

  return canvas;
}

function createSoftShadowCanvas() {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (!ctx) return canvas;

  ctx.clearRect(0, 0, size, size);

  ctx.save();
  ctx.filter = "blur(42px)";
  ctx.fillStyle = "rgba(12, 8, 6, 0.24)";
  ctx.fillRect(116, 120, 280, 280);
  ctx.restore();

  ctx.save();
  ctx.filter = "blur(20px)";
  ctx.fillStyle = "rgba(12, 8, 6, 0.2)";
  ctx.fillRect(134, 136, 244, 244);
  ctx.restore();

  return canvas;
}

function createBackCoverCanvas() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (!ctx) return canvas;

  ctx.fillStyle = "#1a1715";
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = "rgba(240, 224, 200, 0.14)";
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, size - 28, size - 28);

  return canvas;
}

export default function VinylSleeve3D({
  src,
  previewSrc,
  alt,
  shouldReduceMotion,
  className = "",
}: VinylSleeve3DProps) {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLElement>(null);
  const [isReady, setIsReady] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  const shouldReduceMotionRef = useRef(shouldReduceMotion);

  useEffect(() => {
    shouldReduceMotionRef.current = shouldReduceMotion;
  }, [shouldReduceMotion]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let animationFrameId: number | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let cleanupEvents: (() => void) | null = null;
    let disposeThree: (() => void) | null = null;

    setIsReady(false);
    setWebglFailed(false);

    const init = async () => {
      try {
        const [THREE, { RoomEnvironment }] = await Promise.all([
          import("three"),
          import("three/examples/jsm/environments/RoomEnvironment.js"),
        ]);

        if (disposed || !container) return;

        const initialWidth = Math.max(container.clientWidth, 160);
        const initialHeight = Math.max(container.clientHeight, 160);

        const renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(initialWidth, initialHeight, false);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.05;

        const canvas = renderer.domElement;
        canvas.style.width = "100%";
        canvas.style.height = "100%";
        canvas.style.display = "block";
        canvas.style.touchAction = "pan-y";
        container.appendChild(canvas);

        const scene = new THREE.Scene();

        const pmremGenerator = new THREE.PMREMGenerator(renderer);
        const roomEnv = new RoomEnvironment();
        const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
        scene.environment = envRT.texture;
        scene.environmentIntensity = 0.5;
        roomEnv.dispose();
        pmremGenerator.dispose();

        const camera = new THREE.PerspectiveCamera(
          28,
          initialWidth / initialHeight,
          0.1,
          30,
        );
        camera.position.set(0, 0.03, 4.7);

        const hemiLight = new THREE.HemisphereLight(0xfff6ea, 0x2a2018, 0.85);
        scene.add(hemiLight);

        const keyLight = new THREE.DirectionalLight(0xfff4e6, 1.45);
        keyLight.position.set(-2.2, 3.0, 4.5);
        scene.add(keyLight);

        const rimLight = new THREE.DirectionalLight(0xdce8ff, 0.75);
        rimLight.position.set(3.2, 1.2, -1.8);
        scene.add(rimLight);

        const softShadowTexture = new THREE.CanvasTexture(
          createSoftShadowCanvas(),
        );
        const shadowGeo = new THREE.PlaneGeometry(3.45, 3.45);
        const shadowMat = new THREE.MeshBasicMaterial({
          map: softShadowTexture,
          transparent: true,
          depthWrite: false,
          opacity: 0.72,
        });
        const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
        shadowPlane.position.set(0.06, -0.09, -0.32);
        scene.add(shadowPlane);

        const sleeveBumpMap = new THREE.CanvasTexture(
          createSmoothSleeveBumpCanvas(),
        );
        const openingEdgeTexture = new THREE.CanvasTexture(
          createSleeveOpeningEdgeCanvas(),
        );
        openingEdgeTexture.colorSpace = THREE.SRGBColorSpace;

        const backCoverTexture = new THREE.CanvasTexture(
          createBackCoverCanvas(),
        );
        backCoverTexture.colorSpace = THREE.SRGBColorSpace;

        const maxAnisotropy = Math.min(
          renderer.capabilities.getMaxAnisotropy(),
          8,
        );
        sleeveBumpMap.anisotropy = maxAnisotropy;

        const openingEdgeMat = new THREE.MeshStandardMaterial({
          map: openingEdgeTexture,
          roughness: 0.86,
          metalness: 0.02,
        });

        const spineMat = new THREE.MeshStandardMaterial({
          color: 0x2b241f,
          roughness: 0.76,
          metalness: 0.03,
        });

        const edgeMat = new THREE.MeshStandardMaterial({
          color: 0x231e1b,
          roughness: 0.84,
          metalness: 0.02,
        });

        const frontArtMat = new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          roughness: 0.54,
          metalness: 0.02,
          clearcoat: 0.16,
          clearcoatRoughness: 0.5,
          bumpMap: sleeveBumpMap,
          bumpScale: 0.008,
        });

        const backArtMat = new THREE.MeshStandardMaterial({
          map: backCoverTexture,
          roughness: 0.76,
          metalness: 0.02,
        });

        const sleeveGeo = new THREE.BoxGeometry(2.0, 2.0, 0.064);
        const sleeveMesh = new THREE.Mesh(sleeveGeo, [
          openingEdgeMat,
          spineMat,
          edgeMat,
          edgeMat,
          frontArtMat,
          backArtMat,
        ]);
        scene.add(sleeveMesh);

        const REST_ROT_Y = -0.09;
        const REST_ROT_X = 0.04;

        let targetRotX = REST_ROT_X;
        let targetRotY = REST_ROT_Y;
        let currentRotX = REST_ROT_X;
        let currentRotY = REST_ROT_Y;
        let lastTime = performance.now();

        const renderFrame = () => {
          sleeveMesh.rotation.x = currentRotX;
          sleeveMesh.rotation.y = currentRotY;
          shadowPlane.position.x = 0.06 - currentRotY * 0.14;
          shadowPlane.position.y = -0.09 + currentRotX * 0.12;
          renderer.render(scene, camera);
        };

        const tick = (now: number) => {
          animationFrameId = null;
          if (disposed) return;

          const dt = Math.min(Math.max((now - lastTime) / 1000, 0.001), 0.05);
          lastTime = now;

          const reduceMotion = shouldReduceMotionRef.current;
          const damp = reduceMotion ? 1 : 1 - Math.exp(-4.5 * dt);

          currentRotX += (targetRotX - currentRotX) * damp;
          currentRotY += (targetRotY - currentRotY) * damp;

          const settled =
            Math.abs(targetRotX - currentRotX) < 0.0003 &&
            Math.abs(targetRotY - currentRotY) < 0.0003;

          if (settled) {
            currentRotX = targetRotX;
            currentRotY = targetRotY;
          }

          renderFrame();

          if (!settled) {
            animationFrameId = requestAnimationFrame(tick);
          }
        };

        const scheduleRender = () => {
          if (disposed || animationFrameId !== null) return;
          lastTime = performance.now();
          animationFrameId = requestAnimationFrame(tick);
        };

        const textureLoader = new THREE.TextureLoader();
        let loadedCoverTexture: import("three").Texture | null = null;

        const applyCoverTexture = (texture: import("three").Texture) => {
          if (disposed) {
            texture.dispose();
            return;
          }

          loadedCoverTexture = texture;
          texture.colorSpace = THREE.SRGBColorSpace;
          texture.anisotropy = maxAnisotropy;
          texture.needsUpdate = true;

          frontArtMat.map = texture;
          frontArtMat.needsUpdate = true;
          setIsReady(true);
          renderFrame();
        };

        const primaryUrl = resolveSameOriginTextureUrl(src);
        textureLoader.load(primaryUrl, applyCoverTexture, undefined, () => {
          if (disposed) return;
          if (primaryUrl !== DEFAULT_COVER_ART) {
            textureLoader.load(
              DEFAULT_COVER_ART,
              applyCoverTexture,
              undefined,
              () => {
                if (!disposed) {
                  setIsReady(true);
                  renderFrame();
                }
              },
            );
          } else {
            setIsReady(true);
            renderFrame();
          }
        });

        const handlePointerMove = (event: PointerEvent) => {
          if (shouldReduceMotionRef.current) return;
          const rect = canvas.getBoundingClientRect();
          if (rect.width <= 0 || rect.height <= 0) return;

          const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
          const ny = -(((event.clientY - rect.top) / rect.height) * 2 - 1);

          targetRotY = REST_ROT_Y + nx * 0.16;
          targetRotX = REST_ROT_X - ny * 0.11;
          scheduleRender();
        };

        const handlePointerLeave = () => {
          targetRotX = REST_ROT_X;
          targetRotY = REST_ROT_Y;
          scheduleRender();
        };

        canvas.addEventListener("pointermove", handlePointerMove);
        canvas.addEventListener("pointerleave", handlePointerLeave);

        cleanupEvents = () => {
          canvas.removeEventListener("pointermove", handlePointerMove);
          canvas.removeEventListener("pointerleave", handlePointerLeave);
        };

        const handleResize = () => {
          if (!container || disposed) return;
          const w = Math.max(container.clientWidth, 120);
          const h = Math.max(container.clientHeight, 120);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h, false);
          renderFrame();
        };

        if (typeof ResizeObserver !== "undefined") {
          resizeObserver = new ResizeObserver(handleResize);
          resizeObserver.observe(container);
        }

        renderFrame();

        disposeThree = () => {
          sleeveGeo.dispose();
          shadowGeo.dispose();

          openingEdgeMat.dispose();
          spineMat.dispose();
          edgeMat.dispose();
          frontArtMat.dispose();
          backArtMat.dispose();
          shadowMat.dispose();

          sleeveBumpMap.dispose();
          openingEdgeTexture.dispose();
          softShadowTexture.dispose();
          backCoverTexture.dispose();
          loadedCoverTexture?.dispose();
          envRT.dispose();

          renderer.dispose();
          canvas.remove();
        };
      } catch {
        if (!disposed) {
          setWebglFailed(true);
        }
      }
    };

    void init();

    return () => {
      disposed = true;
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }
      resizeObserver?.disconnect();
      cleanupEvents?.();
      disposeThree?.();
    };
  }, [src]);

  if (webglFailed) {
    return (
      <div className={`relative aspect-square w-full ${className}`}>
        <CoverArtImage
          src={src}
          previewSrc={previewSrc}
          alt={alt}
          width={300}
          height={300}
          sizes="300px"
          loading="eager"
          iconSize={34}
          showSleeveCrease={true}
          className="h-full w-full shadow-[0_14px_32px_rgba(0,0,0,0.22)] ring-1 ring-inset ring-white/15"
        />
      </div>
    );
  }

  const showSkeleton = !isReady;
  const hasProgressivePreview = Boolean(previewSrc) && showSkeleton;

  return (
    <div
      className={`relative select-none ${className}`}
      aria-busy={showSkeleton || undefined}
    >
      <figure
        ref={containerRef}
        aria-label={alt}
        className={`m-0 h-full w-full transition-opacity duration-300 ease-out motion-reduce:transition-none ${
          showSkeleton ? "opacity-0" : "opacity-100"
        }`}
      />

      {showSkeleton && (
        <output
          aria-label={t("listening.loadingCover")}
          className="pointer-events-none absolute inset-0 flex items-center justify-center p-4"
        >
          <div className="relative aspect-square h-full max-h-full max-w-full overflow-hidden border border-poster-dark/15 bg-poster-bg-light/85 shadow-[0_12px_28px_rgba(0,0,0,0.2)]">
            {hasProgressivePreview && previewSrc && (
              <Image
                src={previewSrc}
                alt=""
                width={300}
                height={300}
                loading="eager"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full scale-105 object-cover opacity-70 blur-[3px]"
              />
            )}
            <div
              className={`absolute inset-0 flex items-center justify-center ${
                hasProgressivePreview ? "bg-poster-bg/35" : ""
              }`}
            >
              <span
                aria-hidden="true"
                className="animate-cover-shimmer pointer-events-none absolute inset-0"
                style={{
                  background:
                    "linear-gradient(110deg, transparent 15%, color-mix(in srgb, var(--poster-cream) 38%, transparent) 50%, transparent 85%)",
                }}
              />
              <DiscIcon
                aria-hidden="true"
                size={32}
                weight="duotone"
                className={`relative z-10 ${
                  hasProgressivePreview
                    ? "text-poster-cream/85 drop-shadow-[0_1px_4px_rgba(0,0,0,0.45)]"
                    : "text-poster-dark/35"
                }`}
              />
            </div>
          </div>
        </output>
      )}
    </div>
  );
}
