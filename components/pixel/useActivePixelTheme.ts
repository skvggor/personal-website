"use client";

import {
  getPixelTheme,
  type PixelThemeConfig,
  type PixelThemeId,
} from "@/lib/pixel/palettes";

export function useActivePixelTheme(
  themeId: PixelThemeId = "sumi",
): PixelThemeConfig {
  return getPixelTheme(themeId);
}
