"use client";

import { useEffect, useState } from "react";
import {
  getPixelTheme,
  PIXEL_THEMES,
  type PixelThemeConfig,
  type PixelThemeId,
} from "@/lib/pixel/palettes";

function resolveThemeId(
  value: string | undefined,
  fallback: PixelThemeId,
): PixelThemeId {
  if (value && PIXEL_THEMES.some((theme) => theme.id === value)) {
    return value as PixelThemeId;
  }
  return fallback;
}

export function useActivePixelTheme(
  fallback: PixelThemeId = "sumi",
): PixelThemeConfig {
  const [themeId, setThemeId] = useState<PixelThemeId>(fallback);

  useEffect(() => {
    const sync = () => {
      const current = document.documentElement.dataset.theme;
      setThemeId(resolveThemeId(current, fallback));
    };

    sync();

    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    return () => observer.disconnect();
  }, [fallback]);

  return getPixelTheme(themeId);
}
