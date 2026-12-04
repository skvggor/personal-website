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

const DEFAULT_GLOW_COLOR = "rgba(230, 185, 110, 0.55)";
const DEFAULT_RING_COLOR = "rgba(240, 212, 160, 0.85)";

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
    setGlowColor(rgbTupleToCss(palette.primary, 0.65));
    setRingColor(rgbTupleToCss(palette.highlight, 0.88));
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
          className="group relative block cursor-pointer transition-transform duration-500 ease-out hover:scale-[1.03] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-poster-cream"
        >
          <HexagonFrame
            className="aspect-square w-[min(500px,84vw)] transition-[filter] duration-500 group-hover:brightness-110"
            halo={{
              visible: photoReady,
              glowColor,
              ringColor,
              label: t("enter"),
            }}
          >
            <ParticleMorph
              width={500}
              height={500}
              imageSource="/profile.avif"
              hoverHintIntervalMilliseconds={6500}
              hoverHintDurationMilliseconds={1600}
              countdownFrom={3}
              morphDurationMilliseconds={750}
              stageHoldMilliseconds={400}
              brightnessThreshold={0}
              pointFillRatio={1.0}
              floatingAmplitude={0.0028}
              backgroundColor={photoBackground}
              transparentDuringCountdown
              onInitialAnimationComplete={handleInitialAnimationComplete}
              stride={2}
            />
          </HexagonFrame>
        </Link>
      </MagneticHover>
    </main>
  );
}
