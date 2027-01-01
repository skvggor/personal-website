"use client";

import { useRouter } from "next/navigation";
import { useCallback, useId, useState } from "react";
import HalftonePortrait3d from "@/components/halftone/halftonePortrait3d";
import HalftoneTooltip from "@/components/halftone/halftoneTooltip";
import { AVATAR_HALFTONE_CONFIG } from "@/lib/halftone/styles";
import { useTranslation } from "@/lib/i18n/context";
import { usePageTransition } from "@/lib/transition/context";

export default function Avatar() {
  const router = useRouter();
  const { t } = useTranslation();
  const { triggerTransition } = usePageTransition();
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
      <HalftoneTooltip
        id={tooltipId}
        text="Wow!"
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
        <HalftonePortrait3d
          config={AVATAR_HALFTONE_CONFIG}
          alt="Marcos Lima"
          trackWindowPointer
          enableDeviceTilt
          className="transition-transform duration-200 hover:scale-[1.04]"
        />
      </button>
    </div>
  );
}
