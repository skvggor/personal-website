"use client";

import PixelAvatar from "@/components/pixel/pixelAvatar";
import { useActivePixelTheme } from "@/components/pixel/useActivePixelTheme";

export default function Avatar() {
  const theme = useActivePixelTheme("terracotta");

  return (
    <div className="relative h-[86px] w-[86px] min-[2560px]:h-[4.3vw] min-[2560px]:w-[4.3vw] shrink-0">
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
    </div>
  );
}
