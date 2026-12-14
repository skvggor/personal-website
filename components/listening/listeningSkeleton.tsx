"use client";

import { DiscIcon } from "@phosphor-icons/react";
import { useTranslation } from "@/lib/i18n/context";

function ShimmerBar({ className }: { readonly className: string }) {
  return (
    <span
      aria-hidden="true"
      className={`relative block overflow-hidden bg-poster-dark/12 ${className}`}
    >
      <span
        className="animate-cover-shimmer pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(110deg, transparent 15%, color-mix(in srgb, var(--poster-cream) 38%, transparent) 50%, transparent 85%)",
        }}
      />
    </span>
  );
}

export default function ListeningSkeleton() {
  const { t } = useTranslation();

  return (
    <output
      aria-busy="true"
      aria-label={t("listening.loadingTrack")}
      data-testid="listening-skeleton"
      className="listening relative flex w-full min-w-0 max-w-[300px] min-[1440px]:max-w-[400px] min-[2560px]:max-w-[14vw] items-start gap-4"
    >
      <div className="relative flex h-[56px] w-[56px] shrink-0 items-center justify-center overflow-hidden rounded-none bg-poster-bg-light/85 shadow-[2px_2px_6px_rgba(0,0,0,0.2)] ring-1 ring-inset ring-poster-dark/15">
        <span
          aria-hidden="true"
          className="animate-cover-shimmer pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(110deg, transparent 15%, color-mix(in srgb, var(--poster-cream) 38%, transparent) 50%, transparent 85%)",
          }}
        />
        <DiscIcon
          aria-hidden="true"
          size={20}
          weight="duotone"
          className="relative z-10 text-poster-dark/35"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-[3px] w-[2px] bg-gradient-to-r from-black/20 via-white/15 to-transparent"
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1.5 pt-0.5">
        <ShimmerBar className="h-[10px] w-20" />
        <ShimmerBar className="h-[15px] w-36 max-w-[88%]" />
        <ShimmerBar className="h-[11px] w-24 max-w-[60%]" />
      </div>
    </output>
  );
}
