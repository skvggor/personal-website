"use client";

import { DiscIcon } from "@phosphor-icons/react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "@/lib/i18n/context";

export const DEFAULT_COVER_ART = "/default-cover-art.webp";

export interface CoverArtImageProps {
  readonly src: string;
  readonly alt: string;
  readonly width: number;
  readonly height: number;
  readonly sizes?: string;
  readonly loading?: "eager" | "lazy";
  readonly previewSrc?: string;
  readonly className?: string;
  readonly imageClassName?: string;
  readonly showVinylIcon?: boolean;
  readonly iconSize?: number;
  readonly showSleeveCrease?: boolean;
  readonly onReady?: () => void;
}

function CoverArtImageInner({
  src,
  alt,
  width,
  height,
  sizes,
  loading = "eager",
  previewSrc,
  className = "",
  imageClassName = "",
  showVinylIcon = true,
  iconSize = 18,
  showSleeveCrease = false,
  onReady,
}: CoverArtImageProps) {
  const { t } = useTranslation();
  const [activeSrc, setActiveSrc] = useState(src || DEFAULT_COVER_ART);
  const [isLoaded, setIsLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const onReadyRef = useRef(onReady);
  const hasNotifiedReadyRef = useRef(false);

  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  const markReady = useCallback(() => {
    setIsLoaded(true);
    if (!hasNotifiedReadyRef.current) {
      hasNotifiedReadyRef.current = true;
      onReadyRef.current?.();
    }
  }, []);

  useEffect(() => {
    const img = imgRef.current;
    if (img?.complete && img.naturalWidth > 0) {
      markReady();
    }
  }, [markReady]);

  const handleLoad = () => {
    markReady();
  };

  const handleError = () => {
    if (activeSrc !== DEFAULT_COVER_ART) {
      setActiveSrc(DEFAULT_COVER_ART);
      return;
    }

    markReady();
  };

  const showSkeleton = !isLoaded;
  const hasProgressivePreview =
    Boolean(previewSrc) && previewSrc !== activeSrc && showSkeleton;

  return (
    <div
      className={`relative overflow-hidden bg-poster-dark/10 ${className}`}
      aria-busy={showSkeleton || undefined}
      data-cover-state={showSkeleton ? "loading" : "loaded"}
    >
      {hasProgressivePreview && previewSrc && (
        <Image
          src={previewSrc}
          alt=""
          width={width}
          height={height}
          sizes={sizes}
          loading="eager"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full scale-105 object-cover opacity-75 blur-[3px]"
        />
      )}

      <Image
        ref={imgRef}
        key={activeSrc}
        src={activeSrc}
        alt={alt}
        width={width}
        height={height}
        sizes={sizes}
        loading={loading}
        onLoad={handleLoad}
        onError={handleError}
        className={`h-full w-full object-cover transition-[opacity,transform] duration-300 ease-out motion-reduce:transition-none ${
          showSkeleton ? "scale-[1.03] opacity-0" : "scale-100 opacity-100"
        } ${imageClassName}`}
      />

      {showSkeleton && (
        <output
          aria-label={t("listening.loadingCover")}
          data-testid="cover-skeleton"
          className={`pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden ${
            hasProgressivePreview ? "bg-poster-bg/35" : "bg-poster-bg-light/85"
          }`}
        >
          <span
            aria-hidden="true"
            className="animate-cover-shimmer pointer-events-none absolute inset-0"
            style={{
              background:
                "linear-gradient(110deg, transparent 15%, color-mix(in srgb, var(--poster-cream) 36%, transparent) 50%, transparent 85%)",
            }}
          />
          {showVinylIcon && (
            <DiscIcon
              aria-hidden="true"
              size={iconSize}
              weight="duotone"
              className={`relative z-10 ${
                hasProgressivePreview
                  ? "text-poster-cream/85 drop-shadow-[0_1px_4px_rgba(0,0,0,0.45)]"
                  : "text-poster-dark/35"
              }`}
            />
          )}
        </output>
      )}

      {showSleeveCrease && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-[3px] z-20 w-[2px] bg-gradient-to-r from-black/35 via-white/20 to-transparent"
        />
      )}
    </div>
  );
}

export default function CoverArtImage(props: CoverArtImageProps) {
  return (
    <CoverArtImageInner
      key={props.src}
      {...props}
    />
  );
}
