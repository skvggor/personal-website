"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";
import HalftoneAmbientBackground from "@/components/halftone/halftoneAmbientBackground";
import HalftonePortrait3d from "@/components/halftone/halftonePortrait3d";
import HalftoneSpeechBubble from "@/components/halftone/halftoneSpeechBubble";
import { DEFAULT_HALFTONE_CONFIG } from "@/lib/halftone/styles";
import { useTranslation } from "@/lib/i18n/context";
import { usePageTransition } from "@/lib/transition/context";

export default function Home() {
  const router = useRouter();
  const { t } = useTranslation();
  const { triggerTransition } = usePageTransition();
  const enterLabel = t("enter").toUpperCase();

  const handleEnter = (event: MouseEvent<HTMLAnchorElement>) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    triggerTransition(() => router.push("/home"), { variant: "route" });
  };

  return (
    <main
      className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-4"
      style={{
        backgroundColor: "rgb(22, 20, 17)",
        color: "rgb(212, 196, 168)",
      }}
    >
      <HalftoneAmbientBackground />

      <div className="relative z-10 flex w-full flex-col items-center gap-6">
        <Link
          href="/home"
          onClick={handleEnter}
          aria-label={enterLabel}
          className="group inline-flex cursor-pointer transition-transform duration-150 hover:-translate-x-px hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-8"
        >
          <HalftoneSpeechBubble className="gap-2.5">
            <span>{enterLabel}</span>
            <span
              aria-hidden="true"
              className="transition-transform duration-150 group-hover:translate-x-0.5"
            >
              →
            </span>
          </HalftoneSpeechBubble>
        </Link>

        <Link
          href="/home"
          onClick={handleEnter}
          aria-label={enterLabel}
          className="group block cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-8"
        >
          <div className="mx-auto aspect-square w-[min(440px,84vw)] transition-transform duration-150 group-hover:-translate-y-1">
            <HalftonePortrait3d
              config={DEFAULT_HALFTONE_CONFIG}
              alt="Marcos Lima"
              trackWindowPointer
              enableDeviceTilt
            />
          </div>
        </Link>
      </div>
    </main>
  );
}
