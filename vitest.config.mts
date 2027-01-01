import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./", import.meta.url)),
    },
  },
  css: {
    postcss: {
      plugins: [],
    },
  },
  test: {
    environment: "node",
    globals: true,
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "lcov"],
      include: [
        "app/page.tsx",
        "app/home/loading.tsx",
        "components/aboutMe/aboutMe.tsx",
        "components/avatar/avatar.tsx",
        "components/kintsugiDivider/kintsugiDivider.tsx",
        "components/madeBy/madeBy.tsx",
        "components/pageTransition/pageTransition.tsx",
        "components/sashikoBackground/sashikoBackground.tsx",
        "components/scrollReveal/scrollReveal.tsx",
        "components/social/social.tsx",
        "lib/halftone/**/*.ts",
        "lib/random.ts",
        "components/halftone/halftoneAmbientBackground.tsx",
        "components/halftone/halftonePortrait3d.tsx",
        "components/halftone/halftoneShimmer.tsx",
        "components/halftone/halftoneSpeechBubble.tsx",
        "components/halftone/halftoneTooltip.tsx",
        "components/pageTransition/halftoneTransitionOverlay.tsx",
        "scripts/sonar-report.mjs",
        "lib/announcement.ts",
        "lib/seigaiha.ts",
        "lib/i18n/context.tsx",
        "lib/transition/context.tsx",
        "components/textScramble/textScramble.tsx",
        "components/animatedNumber/animatedNumber.tsx",
        "components/magneticHover/magneticHover.tsx",
        "components/loading/loading.tsx",
        "components/languageSelector/languageSelector.tsx",
        "components/status/status.tsx",
        "components/location/location.tsx",
        "components/announcementBar/announcementBar.tsx",
        "app/api/listening/route.ts",
        "app/robots.ts",
        "app/sitemap.ts",
        "components/listening/**/*.tsx",
        "lib/lastfm.ts",
        "proxy.ts",
      ],
      exclude: ["**/*.test.*", "**/*.d.ts"],
      thresholds: { lines: 80, functions: 80, statements: 80, branches: 80 },
    },
  },
});
