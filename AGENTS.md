# Project guide

Personal website built with Next.js 16, React 19, TypeScript 7, Tailwind CSS 4,
Motion, Phosphor Icons, Biome and Vitest.

## Rules

- Read the relevant Next.js guide in `node_modules/next/dist/docs/` before changing
  Next.js APIs.
- Use strict TypeScript and the `@/*` path alias. Relative imports are only for
  files in the same directory.
- Keep pure particle math in `lib/particles` and DOM/WebGL integration in
  `components/particles`.
- Components should stay thin and new types should be colocated. Match existing
  conventions when editing legacy files.
- Preserve themes and the no-flash theme bootstrap in `app/globals.css` and
  `app/layout.tsx`. Add translations to both message files in
  `lib/i18n/messages/`.
- Write code and identifiers in English. Avoid unnecessary comments and `any`.

## Validation

```bash
npm run lint
npm run type-check
npm test
npm run build
npm run sonar
```

Maintain at least 80% coverage. Use the `jsdom` Vitest environment for DOM tests.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
