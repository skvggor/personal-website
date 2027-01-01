"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCallback, useId, useState } from "react";
import HalftoneTooltip from "@/components/halftone/halftoneTooltip";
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
        <Image
          src="/halftone/avatar-halftone.svg"
          alt="Marcos Lima"
          width={86}
          height={86}
          unoptimized
          priority
          className="block h-full w-full object-contain transition-transform duration-200 hover:scale-[1.04]"
        />
      </button>
    </div>
  );
}
