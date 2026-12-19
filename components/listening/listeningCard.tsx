"use client";

import {
  CaretUpIcon,
  DiscIcon,
  LastfmLogoIcon,
  SpotifyLogoIcon,
  TidalLogoIcon,
  XIcon,
} from "@phosphor-icons/react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Variants,
} from "motion/react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import CoverArtImage from "@/components/listening/coverArtImage";
import PixelMeltOverlay from "@/components/listening/pixelMeltOverlay";
import {
  extractDominantColorFromPixels,
  getContrastingInk,
  getVinylLabelSpec,
  invertRgbColor,
  resolveSameOriginImageUrl,
} from "@/lib/dominantColor";
import { useTranslation } from "@/lib/i18n/context";

interface ListeningCardProps {
  readonly coverArt: string;
  readonly coverArtLarge?: string;
  readonly label: ReactNode;
  readonly trackName: string;
  readonly artist: string;
  readonly album?: string;
  readonly trackUrl?: string;
  readonly profileUrl?: string;
  readonly isPlaying: boolean;
}

const POSTER_EASE = [0.16, 1, 0.3, 1] as const;
const EXIT_EASE = [0.4, 0, 1, 1] as const;

const coverVariants: Variants = {
  initial: {
    clipPath: "inset(100% 0% 0% 0%)",
    y: 12,
    scale: 1.14,
    rotate: 4,
    opacity: 0.5,
  },
  animate: {
    clipPath: "inset(0% 0% 0% 0%)",
    y: 0,
    scale: 1,
    rotate: 0,
    opacity: 1,
    transition: {
      duration: 0.55,
      ease: POSTER_EASE,
    },
  },
  exit: {
    y: -14,
    scale: 0.88,
    rotate: -5,
    opacity: 0,
    filter: "blur(4px)",
    transition: {
      duration: 0.28,
      ease: EXIT_EASE,
    },
  },
};

const reducedCoverVariants: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.15 } },
  exit: { opacity: 0, transition: { duration: 0.1 } },
};

const infoContainerVariants: Variants = {
  initial: {},
  animate: {
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.06,
    },
  },
  exit: {
    transition: {
      staggerChildren: 0.04,
      staggerDirection: -1,
    },
  },
};

const reducedContainerVariants: Variants = {
  initial: {},
  animate: {},
  exit: {},
};

const lineVariants: Variants = {
  initial: {
    y: "110%",
    opacity: 0,
    filter: "blur(4px)",
    skewY: 2.5,
  },
  animate: {
    y: "0%",
    opacity: 1,
    filter: "blur(0px)",
    skewY: 0,
    transition: {
      duration: 0.52,
      ease: POSTER_EASE,
    },
  },
  exit: {
    y: "-110%",
    opacity: 0,
    filter: "blur(3px)",
    transition: {
      duration: 0.24,
      ease: EXIT_EASE,
    },
  },
};

const reducedLineVariants: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.15 } },
  exit: { opacity: 0, transition: { duration: 0.1 } },
};

const accentRuleVariants: Variants = {
  initial: {
    scaleX: 0,
    opacity: 0,
  },
  animate: {
    scaleX: [0, 1, 1],
    opacity: [0, 0.7, 0],
    transition: {
      duration: 0.75,
      times: [0, 0.45, 1],
      ease: POSTER_EASE,
    },
  },
  exit: {
    opacity: 0,
    transition: { duration: 0.12 },
  },
};

const popoverVariants: Variants = {
  initial: {
    opacity: 0,
    y: 8,
    scale: 0.96,
  },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.24,
      ease: POSTER_EASE,
      delayChildren: 0.04,
      staggerChildren: 0.045,
    },
  },
  exit: {
    opacity: 0,
    y: 6,
    scale: 0.97,
    transition: {
      duration: 0.16,
      ease: EXIT_EASE,
    },
  },
};

const reducedPopoverVariants: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.12 } },
  exit: { opacity: 0, transition: { duration: 0.1 } },
};

const popoverItemVariants: Variants = {
  initial: {
    opacity: 0,
    y: 6,
    scale: 0.97,
  },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.28,
      ease: POSTER_EASE,
    },
  },
  exit: {
    opacity: 0,
    transition: { duration: 0.1 },
  },
};

const chevronHintVariants: Variants = {
  initial: {
    opacity: 0,
    y: 6,
    scale: 0.85,
  },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      delay: 0.1,
      duration: 0.26,
      ease: POSTER_EASE,
    },
  },
  exit: {
    opacity: 0,
    y: 3,
    scale: 0.9,
    transition: {
      duration: 0.14,
      ease: EXIT_EASE,
    },
  },
};

const reducedChevronHintVariants: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.12 } },
  exit: { opacity: 0, transition: { duration: 0.1 } },
};

const reducedPopoverItemVariants: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.1 } },
  exit: { opacity: 0, transition: { duration: 0.08 } },
};

function YoutubeMusicIcon({ size = 17 }: { readonly size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 256 256"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="128"
        cy="128"
        r="96"
        stroke="currentColor"
        strokeWidth="20"
      />
      <circle
        cx="128"
        cy="128"
        r="58"
        stroke="currentColor"
        strokeWidth="12"
      />
      <polygon
        points="110,98 164,128 110,158"
        fill="currentColor"
      />
    </svg>
  );
}

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.codePointAt(i) ?? 0;
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function getSafeExternalUrl(url?: string): string | undefined {
  if (!url) return undefined;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" ? parsed.toString() : undefined;
  } catch {
    return undefined;
  }
}

const dominantColorCache = new Map<string, string>();
const SAMPLE_SIZE = 24;

function useDominantColor(src: string): string | null {
  const [result, setResult] = useState<{
    readonly src: string;
    readonly color: string | null;
  }>(() => ({
    src,
    color: dominantColorCache.get(src) ?? null,
  }));

  useEffect(() => {
    if (!src) return;
    const cached = dominantColorCache.get(src);
    if (cached) {
      setResult({ src, color: cached });
      return;
    }

    const imageUrl = resolveSameOriginImageUrl(src);
    if (!imageUrl) return;

    let cancelled = false;
    const image = new Image();

    image.onload = () => {
      if (cancelled) return;
      try {
        const canvas = document.createElement("canvas");
        canvas.width = SAMPLE_SIZE;
        canvas.height = SAMPLE_SIZE;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        ctx.drawImage(image, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
        const { data } = ctx.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
        const extracted = extractDominantColorFromPixels(data);
        if (extracted) {
          dominantColorCache.set(src, extracted);
        }
        setResult({ src, color: extracted });
      } catch {
        setResult({ src, color: null });
      }
    };

    image.onerror = () => {
      if (!cancelled) {
        setResult({ src, color: null });
      }
    };

    image.src = imageUrl;

    return () => {
      cancelled = true;
    };
  }, [src]);

  return result.src === src ? result.color : null;
}

function VinylLabelArtwork({
  coverArt,
  trackKey,
  artist,
  album,
  trackName,
}: {
  readonly coverArt: string;
  readonly trackKey: string;
  readonly artist: string;
  readonly album?: string;
  readonly trackName: string;
}) {
  const dominantColor = useDominantColor(coverArt);
  const hash = hashString(trackKey);
  const accentHue = hash % 360;
  const labelColor = dominantColor
    ? invertRgbColor(dominantColor)
    : `hsl(${accentHue} 55% 62%)`;
  const inkColor = getContrastingInk(labelColor);
  const spec = getVinylLabelSpec(artist, album, trackName);

  return (
    <span
      data-testid="vinyl-label"
      className="absolute left-1/2 top-1/2 h-[22px] w-[22px] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full shadow-inner transition-colors duration-300"
      style={{ backgroundColor: labelColor }}
    >
      <svg
        viewBox="0 0 100 100"
        aria-hidden="true"
        className="absolute inset-0 h-full w-full"
      >
        {spec.layout === "band" && (
          <rect
            x="0"
            y="41"
            width="100"
            height="18"
            fill={inkColor}
            fillOpacity="0.18"
          />
        )}
        {spec.layout === "split" && (
          <rect
            x="0"
            y="0"
            width="100"
            height="48"
            fill={inkColor}
            fillOpacity="0.16"
          />
        )}
        <text
          x="50"
          y="29"
          textAnchor="middle"
          fill={inkColor}
          fontSize="11"
          fontWeight="700"
          letterSpacing="1.4"
          fontFamily="var(--font-dm-mono), monospace"
        >
          {spec.topText}
        </text>
        <text
          x="21"
          y="53"
          textAnchor="middle"
          fill={inkColor}
          fontSize="10"
          fontWeight="700"
          fontFamily="var(--font-dm-mono), monospace"
        >
          {spec.sideLabel}
        </text>
        <text
          x="78"
          y="53"
          textAnchor="middle"
          fill={inkColor}
          fontSize="9"
          fontWeight="600"
          fontFamily="var(--font-dm-mono), monospace"
        >
          {spec.bottomText}
        </text>
        <text
          x="50"
          y="78"
          textAnchor="middle"
          fill={inkColor}
          fillOpacity="0.88"
          fontSize="9.5"
          fontWeight="600"
          letterSpacing="0.8"
          fontFamily="var(--font-dm-mono), monospace"
        >
          {spec.catalogCode}
        </text>
      </svg>
      <span className="absolute left-1/2 top-1/2 z-20 h-[4.5px] w-[4.5px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#09090b]" />
    </span>
  );
}

function getVinylTargetX(
  isPlaying: boolean,
  isInteractivePeek: boolean,
): number {
  if (!isPlaying) {
    return 10;
  }

  return isInteractivePeek ? 32 : 26;
}

function getVinylTransition(
  isInteractivePeek: boolean,
  shouldReduceMotion: boolean,
) {
  if (shouldReduceMotion) {
    return { duration: 0.15 };
  }

  if (isInteractivePeek) {
    return {
      delay: 0,
      type: "spring" as const,
      stiffness: 320,
      damping: 20,
    };
  }

  return {
    delay: 0.18,
    type: "spring" as const,
    stiffness: 220,
    damping: 22,
  };
}

function getVinylSpinProps(shouldSpin: boolean, isInteractivePeek: boolean) {
  if (shouldSpin) {
    return {
      className: "relative h-full w-full rounded-full animate-spin",
      style: { animationDuration: "3.8s" },
    };
  }

  return {
    className:
      "relative h-full w-full rounded-full transition-transform duration-300 ease-out",
    style: { transform: isInteractivePeek ? "rotate(18deg)" : "rotate(0deg)" },
  };
}

function getVinylDiscMotion(
  isPlaying: boolean,
  isInteractivePeek: boolean,
  shouldReduceMotion: boolean,
) {
  const targetX = getVinylTargetX(isPlaying, isInteractivePeek);
  const shouldSpin = isPlaying && !shouldReduceMotion;
  const shouldElevate = isInteractivePeek && !shouldReduceMotion;
  const spin = getVinylSpinProps(shouldSpin, isInteractivePeek);

  return {
    isVisible: isPlaying || shouldElevate,
    initial: shouldReduceMotion
      ? { x: targetX, opacity: 0 }
      : { x: 0, opacity: 0, scale: 0.94, y: 0 },
    animate: {
      x: targetX,
      y: shouldElevate ? -1 : 0,
      opacity: isPlaying ? 1 : 0.92,
      scale: shouldElevate ? 1.05 : 1,
    },
    exit: shouldReduceMotion
      ? { opacity: 0, transition: { duration: 0.12 } }
      : {
          x: 0,
          y: 0,
          opacity: 0,
          scale: 0.94,
          transition: { duration: 0.24, ease: EXIT_EASE },
        },
    transition: getVinylTransition(isInteractivePeek, shouldReduceMotion),
    spinClassName: spin.className,
    spinStyle: spin.style,
  };
}

function VinylSleevePeek({
  isPlaying,
  isInteractivePeek,
  coverArt,
  trackKey,
  artist,
  album,
  trackName,
  shouldReduceMotion,
}: {
  readonly isPlaying: boolean;
  readonly isInteractivePeek: boolean;
  readonly coverArt: string;
  readonly trackKey: string;
  readonly artist: string;
  readonly album?: string;
  readonly trackName: string;
  readonly shouldReduceMotion: boolean;
}) {
  const vinyl = getVinylDiscMotion(
    isPlaying,
    isInteractivePeek,
    shouldReduceMotion,
  );

  return (
    <AnimatePresence
      mode="wait"
      initial={false}
    >
      {vinyl.isVisible && (
        <motion.div
          key={trackKey}
          aria-hidden="true"
          data-testid="vinyl-disc"
          className="pointer-events-none absolute top-[1px] left-[2px] z-0 h-[54px] w-[54px] transform-gpu rounded-full"
          initial={vinyl.initial}
          animate={vinyl.animate}
          exit={vinyl.exit}
          transition={vinyl.transition}
        >
          <div
            className="relative h-full w-full overflow-hidden rounded-full border border-[#2f2f35] shadow-[0_2px_8px_rgba(0,0,0,0.45)]"
            style={{
              background:
                "repeating-radial-gradient(circle at center, #09090b 0px, #09090b 1.3px, #19191d 1.8px, #0d0d10 2.6px)",
            }}
          >
            <div
              className={vinyl.spinClassName}
              style={vinyl.spinStyle}
            >
              <span className="pointer-events-none absolute inset-[4px] rounded-full border border-white/[0.06]" />
              <span className="pointer-events-none absolute inset-[9px] rounded-full border border-white/[0.05]" />
              <span className="pointer-events-none absolute inset-[13px] rounded-full border border-white/[0.08]" />
              <VinylLabelArtwork
                coverArt={coverArt}
                trackKey={trackKey}
                artist={artist}
                album={album}
                trackName={trackName}
              />
            </div>

            <span
              className="pointer-events-none absolute inset-0 rounded-full"
              style={{
                background:
                  "conic-gradient(from 25deg, transparent 0deg, rgba(255,255,255,0.16) 28deg, rgba(255,255,255,0.03) 55deg, transparent 90deg, transparent 180deg, rgba(255,255,255,0.12) 208deg, transparent 245deg)",
              }}
            />
            <span className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-white/10" />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function LiveStatusBadge({
  isPlaying,
  label,
  profileUrl,
  shouldReduceMotion,
}: {
  readonly isPlaying: boolean;
  readonly label: ReactNode;
  readonly profileUrl?: string;
  readonly shouldReduceMotion: boolean;
}) {
  const safeProfileUrl = getSafeExternalUrl(profileUrl);

  const content = (
    <>
      {isPlaying && (
        <DiscIcon
          size={12}
          weight="bold"
          className={shouldReduceMotion ? undefined : "animate-spin"}
          style={shouldReduceMotion ? undefined : { animationDuration: "3s" }}
        />
      )}
      <span>{label}</span>
    </>
  );

  const sharedClass =
    "inline-flex items-center gap-1.5 text-[0.65rem] min-[2560px]:text-[0.5vw] font-bold uppercase tracking-[0.15em] text-poster-dark/70";

  return (
    <AnimatePresence
      mode="wait"
      initial={false}
    >
      <motion.div
        key={isPlaying ? "playing" : "paused"}
        className="flex items-center"
        initial={shouldReduceMotion ? { opacity: 0 } : { y: 8, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={shouldReduceMotion ? { opacity: 0 } : { y: -8, opacity: 0 }}
        transition={{ duration: 0.24, ease: POSTER_EASE }}
      >
        {safeProfileUrl ? (
          <a
            href={safeProfileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`${sharedClass} transition-colors hover:text-poster-dark`}
          >
            {content}
          </a>
        ) : (
          <span className={sharedClass}>{content}</span>
        )}
      </motion.div>
    </AnimatePresence>
  );
}

function MarqueeText({
  text,
  active,
  shouldReduceMotion,
  className,
}: {
  readonly text: string;
  readonly active: boolean;
  readonly shouldReduceMotion: boolean;
  readonly className: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [overflowDistance, setOverflowDistance] = useState(0);

  useEffect(() => {
    const container = containerRef.current;
    const textElement = textRef.current;
    if (!container || !textElement) return;

    const update = () => {
      const diff = textElement.scrollWidth - container.clientWidth;
      setOverflowDistance(diff > 4 ? diff : 0);
    };

    update();
    if (typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(update);
    observer.observe(container);
    observer.observe(textElement);
    return () => observer.disconnect();
  }, []);

  const shouldScroll = active && overflowDistance > 0 && !shouldReduceMotion;
  const duration = Math.max(5, overflowDistance / 22 + 3.5);

  return (
    <div
      ref={containerRef}
      className="relative overflow-hidden"
      style={
        shouldScroll
          ? {
              maskImage:
                "linear-gradient(to right, transparent 0%, black 8%, black 92%, transparent 100%)",
              WebkitMaskImage:
                "linear-gradient(to right, transparent 0%, black 8%, black 92%, transparent 100%)",
            }
          : undefined
      }
    >
      <motion.span
        ref={textRef}
        className={
          shouldScroll
            ? `inline-block whitespace-nowrap ${className}`
            : `block truncate ${className}`
        }
        animate={
          shouldScroll ? { x: [0, -(overflowDistance + 16), 0] } : { x: 0 }
        }
        transition={
          shouldScroll
            ? {
                duration,
                repeat: Number.POSITIVE_INFINITY,
                repeatDelay: 1.2,
                ease: "easeInOut",
              }
            : { duration: 0.2 }
        }
      >
        {text}
      </motion.span>
    </div>
  );
}

function TrackDetailsPopover({
  coverArt,
  coverArtLarge,
  trackName,
  artist,
  album,
  trackUrl,
  closeLabel,
  shouldReduceMotion,
  onClose,
}: {
  readonly coverArt: string;
  readonly coverArtLarge: string;
  readonly trackName: string;
  readonly artist: string;
  readonly album?: string;
  readonly trackUrl?: string;
  readonly closeLabel: string;
  readonly shouldReduceMotion: boolean;
  readonly onClose: () => void;
}) {
  const query = encodeURIComponent(`${artist} ${trackName}`.trim());
  const safeTrackUrl =
    getSafeExternalUrl(trackUrl) ??
    `https://www.last.fm/music/${encodeURIComponent(artist)}`;

  const quickLinks = [
    {
      label: "Last.fm",
      href: safeTrackUrl,
      icon: (
        <LastfmLogoIcon
          size={17}
          weight="bold"
          aria-hidden="true"
        />
      ),
    },
    {
      label: "Spotify",
      href: `https://open.spotify.com/search/${query}`,
      icon: (
        <SpotifyLogoIcon
          size={17}
          weight="bold"
          aria-hidden="true"
        />
      ),
    },
    {
      label: "Tidal",
      href: `https://listen.tidal.com/search?q=${query}`,
      icon: (
        <TidalLogoIcon
          size={17}
          weight="bold"
          aria-hidden="true"
        />
      ),
    },
    {
      label: "YouTube Music",
      href: `https://music.youtube.com/search?q=${query}`,
      icon: <YoutubeMusicIcon size={17} />,
    },
  ] as const;

  const itemVariants = shouldReduceMotion
    ? reducedPopoverItemVariants
    : popoverItemVariants;

  return (
    <motion.div
      role="dialog"
      aria-label={`${trackName} — ${artist}`}
      className="absolute bottom-full left-0 z-40 mb-3 w-[min(308px,calc(100vw-3rem))] transform-gpu overflow-hidden rounded-none bg-poster-bg-light shadow-[0_16px_38px_rgba(0,0,0,0.38)] ring-1 ring-poster-dark/20"
      variants={shouldReduceMotion ? reducedPopoverVariants : popoverVariants}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      <motion.div
        variants={itemVariants}
        className="relative aspect-square w-full overflow-hidden"
      >
        <CoverArtImage
          src={coverArtLarge}
          previewSrc={coverArt}
          alt={`Cover art for ${trackName}`}
          width={308}
          height={308}
          sizes="308px"
          loading="eager"
          iconSize={34}
          className="h-full w-full"
        />
      </motion.div>

      <div className="p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <motion.div variants={itemVariants}>
              <MarqueeText
                text={trackName}
                active={true}
                shouldReduceMotion={shouldReduceMotion}
                className="text-sm font-bold leading-snug text-poster-dark"
              />
            </motion.div>
            <motion.div
              variants={itemVariants}
              className="mt-0.5"
            >
              <MarqueeText
                text={artist}
                active={true}
                shouldReduceMotion={shouldReduceMotion}
                className="text-[0.72rem] tracking-wider text-poster-dark/75"
              />
            </motion.div>
            {album && (
              <motion.div
                variants={itemVariants}
                className="mt-1 flex items-center gap-1 text-poster-dark/55"
              >
                <DiscIcon
                  size={11}
                  weight="bold"
                  className="shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <MarqueeText
                    text={album}
                    active={true}
                    shouldReduceMotion={shouldReduceMotion}
                    className="text-[0.62rem] uppercase tracking-[0.12em]"
                  />
                </div>
              </motion.div>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="-mt-0.5 -mr-1 flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-none text-poster-dark/50 transition-colors hover:text-poster-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-poster-dark"
          >
            <XIcon
              size={14}
              weight="bold"
            />
          </button>
        </div>

        <div className="mt-3 grid grid-cols-4 gap-1.5 pt-2">
          {quickLinks.map(({ label, href, icon }) => (
            <motion.a
              key={label}
              variants={itemVariants}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={label}
              title={label}
              className="inline-flex h-9 items-center justify-center rounded-none bg-poster-dark/6 text-poster-dark/80 transition-colors hover:bg-poster-dark/14 hover:text-poster-dark"
            >
              {icon}
            </motion.a>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

export default function ListeningCard({
  coverArt,
  coverArtLarge,
  label,
  trackName,
  artist,
  album,
  trackUrl,
  profileUrl,
  isPlaying,
}: ListeningCardProps) {
  const { t } = useTranslation();
  const shouldReduceMotion = useReducedMotion() ?? false;
  const [isCoverHovered, setIsCoverHovered] = useState(false);
  const [isPlayerHovered, setIsPlayerHovered] = useState(false);
  const [isCoverFocused, setIsCoverFocused] = useState(false);
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [loadedTrackKey, setLoadedTrackKey] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const coverButtonRef = useRef<HTMLButtonElement>(null);
  const suppressNextFocusRef = useRef(false);
  const resolvedLargeCover = coverArtLarge || coverArt;
  const trackKey = `${trackName}::${artist}::${coverArt}`;
  const isCoverReady = loadedTrackKey === trackKey;

  const closeAndReturnFocus = () => {
    setIsPopoverOpen(false);
    setIsPlayerHovered(false);
    setIsCoverFocused(false);
    suppressNextFocusRef.current = true;
    coverButtonRef.current?.focus();
  };

  useEffect(() => {
    if (!isPopoverOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setIsPopoverOpen(false);
        setIsPlayerHovered(false);
        setIsCoverFocused(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsPopoverOpen(false);
        setIsPlayerHovered(false);
        setIsCoverFocused(false);
        suppressNextFocusRef.current = true;
        coverButtonRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isPopoverOpen]);

  const isInteractivePeek = isCoverHovered || isPopoverOpen;
  const showExpandChevron =
    (isPlayerHovered || isCoverFocused) && !isPopoverOpen;

  return (
    <div
      ref={rootRef}
      className="listening relative flex w-full min-w-0 max-w-[300px] min-[1440px]:max-w-[400px] min-[2560px]:max-w-[14vw] items-start gap-4"
      data-track-key={trackKey}
      onPointerEnter={() => setIsPlayerHovered(true)}
      onPointerLeave={() => setIsPlayerHovered(false)}
    >
      <AnimatePresence>
        {isPopoverOpen && (
          <TrackDetailsPopover
            coverArt={coverArt}
            coverArtLarge={resolvedLargeCover}
            trackName={trackName}
            artist={artist}
            album={album}
            trackUrl={trackUrl}
            closeLabel={t("listening.closeTrackDetails")}
            shouldReduceMotion={shouldReduceMotion}
            onClose={closeAndReturnFocus}
          />
        )}
      </AnimatePresence>

      <motion.div
        className="relative shrink-0"
        onHoverStart={() => setIsCoverHovered(true)}
        onHoverEnd={() => setIsCoverHovered(false)}
        animate={{
          paddingRight: isPlaying ? 26 : 0,
        }}
        transition={
          shouldReduceMotion
            ? { duration: 0.15 }
            : { type: "spring", stiffness: 220, damping: 22 }
        }
      >
        <VinylSleevePeek
          isPlaying={isPlaying}
          isInteractivePeek={isInteractivePeek}
          coverArt={coverArt}
          trackKey={trackKey}
          artist={artist}
          album={album}
          trackName={trackName}
          shouldReduceMotion={shouldReduceMotion}
        />

        {!shouldReduceMotion && isCoverReady && (
          <AnimatePresence initial={false}>
            <motion.span
              key={trackKey}
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-0 h-[56px] w-[56px] rounded-none border border-poster-dark/45"
              initial={{ scale: 0.94, opacity: 0.6 }}
              animate={{ scale: 1.18, opacity: 0 }}
              transition={{ duration: 0.6, ease: POSTER_EASE }}
            />
          </AnimatePresence>
        )}

        <motion.button
          ref={coverButtonRef}
          type="button"
          onClick={() => setIsPopoverOpen((open) => !open)}
          onFocus={() => {
            if (suppressNextFocusRef.current) {
              suppressNextFocusRef.current = false;
              return;
            }
            setIsCoverFocused(true);
          }}
          onBlur={() => setIsCoverFocused(false)}
          aria-expanded={isPopoverOpen}
          aria-haspopup="dialog"
          aria-label={t("listening.trackDetails", { trackName, artist })}
          className="relative z-10 block h-[56px] w-[56px] transform-gpu cursor-pointer overflow-hidden rounded-none shadow-[3px_0_6px_-2px_rgba(0,0,0,0.65)] ring-1 ring-inset ring-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-poster-dark"
          animate={
            isInteractivePeek && !shouldReduceMotion
              ? { scale: 1.05, rotate: -2, y: -1 }
              : { scale: 1, rotate: 0, y: 0 }
          }
          whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
          transition={{ type: "spring", stiffness: 360, damping: 20 }}
        >
          <AnimatePresence
            mode="popLayout"
            initial={false}
          >
            <motion.div
              key={trackKey}
              className="relative h-full w-full"
              variants={
                shouldReduceMotion ? reducedCoverVariants : coverVariants
              }
              initial="initial"
              animate="animate"
              exit="exit"
            >
              <CoverArtImage
                src={coverArt}
                alt="Cover art"
                width={56}
                height={56}
                loading="eager"
                iconSize={20}
                showSleeveCrease={true}
                onReady={() => setLoadedTrackKey(trackKey)}
                className="h-full w-full"
              />
            </motion.div>
          </AnimatePresence>

          <AnimatePresence>
            {showExpandChevron && (
              <motion.span
                aria-hidden="true"
                data-testid="expand-chevron"
                className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center text-white mix-blend-difference"
                variants={
                  shouldReduceMotion
                    ? reducedChevronHintVariants
                    : chevronHintVariants
                }
                initial="initial"
                animate="animate"
                exit="exit"
              >
                <CaretUpIcon
                  size={26}
                  weight="bold"
                />
              </motion.span>
            )}
          </AnimatePresence>

          <PixelMeltOverlay
            triggerKey={trackKey}
            delay={0}
            cell={5}
            disabled={shouldReduceMotion}
          />
        </motion.button>
      </motion.div>

      <div className="relative min-w-0 flex-1">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30 flex flex-col gap-0.5"
        >
          <div className="relative h-[16px] w-36 max-w-full">
            <PixelMeltOverlay
              triggerKey={trackKey}
              delay={0.06}
              cell={4}
              disabled={shouldReduceMotion}
            />
          </div>
          <div className="relative h-[20px] w-full">
            <PixelMeltOverlay
              triggerKey={trackKey}
              delay={0.12}
              cell={4}
              disabled={shouldReduceMotion}
            />
          </div>
          <div className="relative h-[16px] w-4/5">
            <PixelMeltOverlay
              triggerKey={trackKey}
              delay={0.18}
              cell={4}
              disabled={shouldReduceMotion}
            />
          </div>
        </div>
        <AnimatePresence
          mode="popLayout"
          initial={false}
        >
          <motion.div
            key={trackKey}
            className="relative flex min-w-0 flex-col gap-0.5"
            variants={
              shouldReduceMotion
                ? reducedContainerVariants
                : infoContainerVariants
            }
            initial="initial"
            animate="animate"
            exit="exit"
          >
            <div className="overflow-hidden">
              <motion.div
                variants={
                  shouldReduceMotion ? reducedLineVariants : lineVariants
                }
              >
                <LiveStatusBadge
                  isPlaying={isPlaying}
                  label={label}
                  profileUrl={profileUrl}
                  shouldReduceMotion={shouldReduceMotion}
                />
              </motion.div>
            </div>

            <div className="overflow-hidden">
              <motion.div
                variants={
                  shouldReduceMotion ? reducedLineVariants : lineVariants
                }
              >
                <MarqueeText
                  text={trackName}
                  active={isPlaying}
                  shouldReduceMotion={shouldReduceMotion}
                  className="text-sm min-[2560px]:text-[0.7vw] font-bold leading-tight text-poster-dark"
                />
              </motion.div>
            </div>

            <div className="overflow-hidden">
              <motion.div
                variants={
                  shouldReduceMotion ? reducedLineVariants : lineVariants
                }
              >
                <MarqueeText
                  text={artist}
                  active={isPlaying}
                  shouldReduceMotion={shouldReduceMotion}
                  className="text-[0.7rem] min-[2560px]:text-[0.55vw] tracking-widest text-poster-dark/70"
                />
              </motion.div>
            </div>

            {!shouldReduceMotion && (
              <motion.span
                aria-hidden="true"
                className="pointer-events-none absolute right-0 -bottom-1 left-0 h-[1.5px] origin-left bg-poster-dark/35"
                variants={accentRuleVariants}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
