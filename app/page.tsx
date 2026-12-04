"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import EtherealBackground from "@/components/etherealBackground/etherealBackground";
import {
  type EtherealPalette,
  INITIAL_BACKGROUND_HEX,
  rgbTupleToCss,
  rgbTupleToHex,
} from "@/components/etherealBackground/palette";
import HexagonFrame from "@/components/hexagonFrame/hexagonFrame";
import MagneticHover from "@/components/magneticHover/magneticHover";
import ParticleMorph from "@/components/particles/particleMorph";
import { useTranslation } from "@/lib/i18n/context";

const DEFAULT_GLOW_COLOR = "rgba(230, 185, 110, 0.32)";
const DEFAULT_RING_COLOR = "rgba(240, 212, 160, 0.45)";

export default function Home() {
  const { t } = useTranslation();
  const [photoBackground, setPhotoBackground] = useState(
    INITIAL_BACKGROUND_HEX,
  );
  const [glowColor, setGlowColor] = useState(DEFAULT_GLOW_COLOR);
  const [ringColor, setRingColor] = useState(DEFAULT_RING_COLOR);
  const [photoReady, setPhotoReady] = useState(false);

  const handlePaletteChange = useCallback((palette: EtherealPalette) => {
    setPhotoBackground(rgbTupleToHex(palette.base));
    setGlowColor(rgbTupleToCss(palette.primary, 0.34));
    setRingColor(rgbTupleToCss(palette.highlight, 0.48));
  }, []);

  const handleInitialAnimationComplete = useCallback(() => {
    setPhotoReady(true);
  }, []);

  return (
    <main
      className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-4"
      style={{ backgroundColor: photoBackground }}
    >
      <EtherealBackground onPaletteChange={handlePaletteChange} />
      <MagneticHover
        strength={0.08}
        className="relative z-10"
      >
        <Link
          href="/home"
          aria-label="Enter home"
          className="group relative flex cursor-pointer flex-col items-center gap-6 transition-transform duration-500 ease-out hover:scale-[1.03] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-poster-cream"
        >
          <div className="relative flex items-center justify-center">
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute -inset-4 rounded-full blur-2xl transition-opacity duration-1000 ${
                photoReady ? "opacity-45 group-hover:opacity-80" : "opacity-0"
              }`}
              style={{
                background: `radial-gradient(circle, ${glowColor} 0%, transparent 70%)`,
              }}
            />
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute -inset-2 rounded-full border transition-opacity duration-1000 ${
                photoReady ? "animate-portal-pulse opacity-100" : "opacity-0"
              }`}
              style={{ borderColor: ringColor }}
            />
            <HexagonFrame className="relative aspect-square w-[min(500px,88vw)] transition-[filter] duration-500 group-hover:brightness-110">
              <ParticleMorph
                width={500}
                height={500}
                imageSource="/profile.avif"
                hoverHintIntervalMilliseconds={6500}
                hoverHintDurationMilliseconds={1600}
                countdownFrom={3}
                morphDurationMilliseconds={600}
                stageHoldMilliseconds={400}
                brightnessThreshold={36}
                pointFillRatio={1.0}
                floatingAmplitude={0.004}
                backgroundColor={photoBackground}
                transparentDuringCountdown
                onInitialAnimationComplete={handleInitialAnimationComplete}
                stride={2}
              />
            </HexagonFrame>
          </div>

          <span
            aria-hidden="true"
            className={`pointer-events-none flex flex-col items-center gap-2.5 transition-all duration-1000 ${
              photoReady
                ? "translate-y-0 opacity-100"
                : "translate-y-2 opacity-0"
            }`}
          >
            <span
              className="h-5 w-px transition-transform duration-500 group-hover:scale-y-125"
              style={{
                background: `linear-gradient(to bottom, transparent, ${ringColor})`,
              }}
            />
            <span className="animate-cue-breathe font-[family-name:var(--font-shippori)] text-sm uppercase tracking-[0.35em] text-poster-cream/80 transition-all duration-500 group-hover:tracking-[0.44em] group-hover:text-poster-cream">
              {t("enter")}
            </span>
          </span>
        </Link>
      </MagneticHover>
    </main>
  );
}
