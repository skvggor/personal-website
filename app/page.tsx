"use client";

import { PixelText as PharosPixelText } from "@skvggor/pharos";
import "@skvggor/pharos/styles.css";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";
import PixelAmbientBackground from "@/components/pixel/pixelAmbientBackground";
import PixelAvatar from "@/components/pixel/pixelAvatar";
import PixelSpeechBubble from "@/components/pixel/pixelSpeechBubble";
import PixelText from "@/components/pixel/pixelText";
import { useActivePixelTheme } from "@/components/pixel/useActivePixelTheme";
import { useTranslation } from "@/lib/i18n/context";
import { rgbToCss } from "@/lib/pixel/palettes";
import { usePageTransition } from "@/lib/transition/context";

export default function Home() {
  const router = useRouter();
  const { t } = useTranslation();
  const { triggerTransition } = usePageTransition();
  const theme = useActivePixelTheme("sumi");
  const fgColor = rgbToCss(theme.paper);
  const bgColor = rgbToCss(theme.bg);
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
      style={{ backgroundColor: bgColor, color: fgColor }}
    >
      <PixelAmbientBackground
        theme={theme}
        pixelSize={6}
      />

      <div className="relative z-10 flex flex-col items-center gap-6">
        <Link
          href="/home"
          onClick={handleEnter}
          aria-label={enterLabel}
          className="group inline-flex cursor-pointer transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-8"
        >
          <PixelSpeechBubble
            theme={theme}
            pixelUnit={3}
            padding="6px 14px 4px"
            className="gap-2.5"
          >
            <PharosPixelText
              text={enterLabel}
              pixelSize={1.5}
              gap={0.25}
              pixelShape="square"
              renderOff={false}
              color="currentColor"
              aria-hidden="true"
            />
            <PixelText
              text="→"
              pixelSize={2}
              decorative
              className="transition-transform duration-100 group-hover:translate-x-1"
            />
          </PixelSpeechBubble>
        </Link>

        <Link
          href="/home"
          onClick={handleEnter}
          aria-label={enterLabel}
          className="group block cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-8"
        >
          <div className="aspect-square w-[min(384px,78vw)] transition-transform duration-150 group-hover:-translate-y-1">
            <PixelAvatar
              src="/profile.avif"
              alt="Marcos Lima"
              gridSize={80}
              styleMode="indexed"
              shape="circle"
              theme={theme}
              showBorder={false}
            />
          </div>
        </Link>
      </div>
    </main>
  );
}
