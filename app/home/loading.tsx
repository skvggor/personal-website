import HalftoneShimmer from "@/components/halftone/halftoneShimmer";

function SkeletonBlock({ className }: { readonly className: string }) {
  return (
    <span
      aria-hidden="true"
      className={`relative block overflow-hidden bg-poster-bg-light/75 ${className}`}
    >
      <HalftoneShimmer />
    </span>
  );
}

export default function Loading() {
  return (
    <main
      className="flex h-dvh flex-col justify-between bg-poster-bg"
      aria-busy="true"
      aria-label="Loading"
    >
      <div className="px-8 pt-12 min-[1440px]:px-[8vw] min-[1440px]:pt-[8vh] min-[2560px]:px-[6vw] min-[2560px]:pt-[6vh] max-w-[550px] min-[1440px]:max-w-[700px] min-[2560px]:max-w-[35vw]">
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-4">
            <SkeletonBlock className="h-[86px] w-[86px] shrink-0 rounded-full" />
            <div className="flex flex-col gap-2">
              <SkeletonBlock className="h-7 w-44" />
              <SkeletonBlock className="h-3 w-28" />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <SkeletonBlock className="h-4 w-full max-w-[380px]" />
            <SkeletonBlock className="h-4 w-5/6 max-w-[340px]" />
            <SkeletonBlock className="h-4 w-2/5 max-w-[180px]" />
          </div>

          <SkeletonBlock className="h-3.5 w-44" />

          <div className="flex gap-3">
            <SkeletonBlock className="h-4 w-16" />
            <SkeletonBlock className="h-4 w-16" />
            <SkeletonBlock className="h-4 w-16" />
            <SkeletonBlock className="h-4 w-16" />
          </div>
        </div>
      </div>

      <div className="shrink-0 px-8 pb-6 min-[1440px]:px-[8vw] min-[2560px]:px-[6vw]">
        <div className="border-t border-poster-dark/8 pt-6 flex flex-col gap-4">
          <SkeletonBlock className="h-4 w-36" />
          <div className="flex items-start gap-4 max-w-[300px]">
            <SkeletonBlock className="h-[56px] w-[56px] shrink-0" />
            <div className="flex flex-1 flex-col gap-1.5 pt-0.5">
              <SkeletonBlock className="h-[10px] w-20" />
              <SkeletonBlock className="h-[15px] w-36" />
              <SkeletonBlock className="h-[11px] w-24" />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
