"use client";

import { useRouter } from "next/navigation";
import { useCallback, useId, useState } from "react";
import PixelAvatar from "@/components/pixel/pixelAvatar";
import PixelTooltip from "@/components/pixel/pixelTooltip";
import { useActivePixelTheme } from "@/components/pixel/useActivePixelTheme";
import { useTranslation } from "@/lib/i18n/context";
import { usePageTransition } from "@/lib/transition/context";

export default function Avatar() {
  const router = useRouter();
  const { t } = useTranslation();
  const { triggerTransition } = usePageTransition();
  const theme = useActivePixelTheme("sumi");
  const tooltipId = useId();
  const [isTooltipVisible, setIsTooltipVisible] = useState(false);

  const showTooltip = useCallback(() => {
    setIsTooltipVisible(true);
    router.prefetch("/");
  }, [router]);

  const hideTooltip = useCallback(() => {
    setIsTooltipVisible(false);
  }, []);

  const handleClick = useCallback(() => {
    setIsTooltipVisible(false);
    triggerTransition(() => router.push("/"), { variant: "route" });
  }, [router, triggerTransition]);

  return (
    <div className="relative h-[86px] w-[86px] min-[2560px]:h-[4.3vw] min-[2560px]:w-[4.3vw] shrink-0">
      <PixelTooltip
        id={tooltipId}
        text="Wow!"
        theme={theme}
        visible={isTooltipVisible}
      />
      <button
        type="button"
        onClick={handleClick}
        onPointerEnter={showTooltip}
        onPointerLeave={hideTooltip}
        onFocus={showTooltip}
        onBlur={hideTooltip}
        aria-label={t("avatar.returnToIndex")}
        aria-describedby={isTooltipVisible ? tooltipId : undefined}
        className="relative block h-full w-full cursor-pointer border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-offset-4"
      >
        <PixelAvatar
          src="/profile.avif"
          alt="Marcos Lima"
          gridSize={48}
          styleMode="indexed"
          shape="circle"
          theme={theme}
          showBorder={false}
          animateReveal={false}
          className="transition-transform duration-200 hover:scale-[1.03]"
        />
      </button>
    </div>
  );
}
