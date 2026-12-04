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
  test: {
    environment: "node",
    globals: true,
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "lcov"],
      include: [
        "lib/particles/**/*.ts",
        "components/particles/**/*.{ts,tsx}",
        "components/hexagonFrame/**/*.{ts,tsx}",
        "components/etherealBackground/**/*.{ts,tsx}",
        "scripts/sonar-report.mjs",
        "lib/announcement.ts",
        "lib/seigaiha.ts",
        "lib/i18n/context.tsx",
        "lib/transition/context.tsx",
        "components/themeSelector/themeSelector.tsx",
        "components/textScramble/textScramble.tsx",
        "components/animatedNumber/animatedNumber.tsx",
        "components/magneticHover/magneticHover.tsx",
        "components/loading/loading.tsx",
        "components/languageSelector/languageSelector.tsx",
        "components/status/status.tsx",
        "components/location/location.tsx",
        "components/announcementBar/announcementBar.tsx",
        "app/robots.ts",
        "app/sitemap.ts",
        "proxy.ts",
      ],
      exclude: ["**/*.test.*", "**/*.d.ts"],
      thresholds: { lines: 80, functions: 80, statements: 80, branches: 80 },
    },
  },
});
