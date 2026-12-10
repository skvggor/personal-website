"use client";

import { DiscIcon, WaveformIcon } from "@phosphor-icons/react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Variants,
} from "motion/react";
import Image from "next/image";
import type { ReactNode } from "react";

interface ListeningCardProps {
  readonly coverArt: string;
  readonly label: ReactNode;
  readonly trackName: string;
  readonly artist: string;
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

export default function ListeningCard({
  coverArt,
  label,
  trackName,
  artist,
  isPlaying,
}: ListeningCardProps) {
  const shouldReduceMotion = useReducedMotion() ?? false;
  const trackKey = `${trackName}::${artist}::${coverArt}`;

  return (
    <div
      className="listening flex items-start gap-4 min-w-0 max-w-[300px] min-[1440px]:max-w-[400px] min-[2560px]:max-w-[14vw]"
      data-track-key={trackKey}
    >
      <div className="relative shrink-0">
        {!shouldReduceMotion && (
          <AnimatePresence initial={false}>
            <motion.span
              key={trackKey}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-lg border border-poster-dark/45"
              initial={{ scale: 0.94, opacity: 0.6 }}
              animate={{ scale: 1.18, opacity: 0 }}
              transition={{ duration: 0.6, ease: POSTER_EASE }}
            />
          </AnimatePresence>
        )}

        <motion.div
          className="relative h-[56px] w-[56px] min-[2560px]:h-[2.4vw] min-[2560px]:w-[2.4vw] rounded-lg overflow-hidden"
          whileHover={shouldReduceMotion ? undefined : { scale: 1.05 }}
          transition={{ type: "spring", stiffness: 400, damping: 15 }}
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
              <Image
                className="h-full w-full object-cover"
                src={coverArt}
                alt="Cover art"
                width={56}
                height={56}
              />
              {!shouldReduceMotion && (
                <motion.div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(110deg, transparent 20%, var(--poster-cream) 50%, transparent 80%)",
                  }}
                  initial={{ x: "-130%", opacity: 0 }}
                  animate={{ x: "130%", opacity: [0, 0.5, 0] }}
                  transition={{
                    duration: 0.65,
                    delay: 0.1,
                    ease: POSTER_EASE,
                  }}
                />
              )}
            </motion.div>
          </AnimatePresence>

          <AnimatePresence initial={false}>
            {isPlaying && (
              <motion.div
                key="playing-overlay"
                className="absolute inset-0 bg-poster-dark/20 flex items-center justify-center"
                initial={{ opacity: 0 }}
                animate={
                  shouldReduceMotion
                    ? { opacity: 0.6 }
                    : { opacity: [0.4, 0.8, 0.4] }
                }
                exit={{ opacity: 0, transition: { duration: 0.2 } }}
                transition={{
                  duration: 2,
                  repeat: shouldReduceMotion ? 0 : Number.POSITIVE_INFINITY,
                  ease: "easeInOut",
                }}
              >
                <WaveformIcon
                  size={20}
                  weight="bold"
                  className="text-poster-cream"
                />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>

      <div className="relative flex-1 min-w-0">
        <AnimatePresence
          mode="popLayout"
          initial={false}
        >
          <motion.div
            key={trackKey}
            className="relative flex flex-col gap-0.5 min-w-0"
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
              <motion.span
                variants={
                  shouldReduceMotion ? reducedLineVariants : lineVariants
                }
                className="flex items-center gap-1.5 text-poster-dark/70 text-[0.65rem] min-[2560px]:text-[0.5vw] font-bold uppercase tracking-[0.15em]"
              >
                {isPlaying ? (
                  <DiscIcon
                    size={12}
                    weight="bold"
                    className={shouldReduceMotion ? undefined : "animate-spin"}
                    style={
                      shouldReduceMotion
                        ? undefined
                        : { animationDuration: "3s" }
                    }
                  />
                ) : null}
                {label}
              </motion.span>
            </div>

            <div className="overflow-hidden">
              <motion.span
                variants={
                  shouldReduceMotion ? reducedLineVariants : lineVariants
                }
                className="block font-bold text-poster-dark text-sm min-[2560px]:text-[0.7vw] leading-tight truncate"
              >
                {trackName}
              </motion.span>
            </div>

            <div className="overflow-hidden">
              <motion.span
                variants={
                  shouldReduceMotion ? reducedLineVariants : lineVariants
                }
                className="block text-poster-dark/70 text-[0.7rem] min-[2560px]:text-[0.55vw] tracking-widest truncate"
              >
                {artist}
              </motion.span>
            </div>

            {!shouldReduceMotion && (
              <motion.span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-1 left-0 right-0 h-[1.5px] origin-left bg-poster-dark/35"
                variants={accentRuleVariants}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
