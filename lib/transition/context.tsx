"use client";

import { usePathname } from "next/navigation";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import HalftoneTransitionOverlay from "@/components/pageTransition/halftoneTransitionOverlay";

type Phase = "idle" | "fadeOut" | "loader" | "fadeIn";
export type TransitionVariant = "language" | "route";

interface TransitionOptions {
  readonly variant?: TransitionVariant;
}

interface TransitionContextValue {
  phase: Phase;
  triggerTransition: (
    onChange: () => void,
    options?: TransitionOptions,
  ) => void;
}

const TransitionContext = createContext<TransitionContextValue | null>(null);

const TIMING_BY_VARIANT: Record<
  TransitionVariant,
  {
    readonly enterMs: number;
    readonly holdMs: number;
    readonly exitMs: number;
  }
> = {
  language: {
    enterMs: 360,
    holdMs: 180,
    exitMs: 360,
  },
  route: {
    enterMs: 640,
    holdMs: 320,
    exitMs: 640,
  },
};

export function TransitionProvider({
  children,
}: {
  readonly children: ReactNode;
}) {
  const pathname = usePathname();
  const [phase, setPhase] = useState<Phase>("idle");
  const [isOverlayActive, setIsOverlayActive] = useState(false);
  const [progress, setProgress] = useState(0);

  const phaseRef = useRef<Phase>("idle");
  phaseRef.current = phase;
  const pathnameRef = useRef<string>(pathname);
  pathnameRef.current = pathname;

  const waitingForRouteRef = useRef(false);
  const originPathnameRef = useRef<string>("");
  const exitCallbackRef = useRef<(() => void) | null>(null);

  const rafRef = useRef<number | null>(null);
  const timerIdsRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    for (const id of timerIdsRef.current) {
      window.clearTimeout(id);
    }
    timerIdsRef.current = [];
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  // If a route transition is holding opaque waiting for Next.js to render the new route,
  // start revealing as soon as pathname actually changes.
  useEffect(() => {
    if (
      waitingForRouteRef.current &&
      pathname !== originPathnameRef.current &&
      exitCallbackRef.current
    ) {
      waitingForRouteRef.current = false;
      const startExit = exitCallbackRef.current;
      exitCallbackRef.current = null;
      requestAnimationFrame(() => {
        startExit();
      });
    }
  }, [pathname]);

  const animateRange = useCallback(
    (from: number, to: number, durationMs: number, onDone: () => void) => {
      const startTime = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - startTime) / durationMs);
        setProgress(from + (to - from) * t);
        if (t < 1) {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          rafRef.current = null;
          onDone();
        }
      };
      rafRef.current = requestAnimationFrame(tick);
    },
    [],
  );

  const triggerTransition = useCallback(
    (onChange: () => void, options?: TransitionOptions) => {
      if (phaseRef.current !== "idle") return;

      const prefersReduced =
        typeof window !== "undefined" &&
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (prefersReduced) {
        onChange();
        return;
      }

      const variant: TransitionVariant = options?.variant ?? "language";
      const timing = TIMING_BY_VARIANT[variant];

      clearTimers();
      waitingForRouteRef.current = false;
      exitCallbackRef.current = null;
      originPathnameRef.current = pathnameRef.current;

      setPhase("fadeOut");
      setProgress(0);
      setIsOverlayActive(true);

      const finish = () => {
        clearTimers();
        waitingForRouteRef.current = false;
        exitCallbackRef.current = null;
        setPhase("idle");
        setIsOverlayActive(false);
        setProgress(0);
      };

      const startExit = () => {
        if (phaseRef.current === "idle") return;
        setPhase("fadeIn");
        animateRange(0.6, 1.0, timing.exitMs, finish);
      };

      const enterTimer = window.setTimeout(() => {
        // Curtain is now 100% opaque — safe to swap route or language
        setProgress(0.45);
        setPhase("loader");
        onChange();

        if (variant === "route") {
          waitingForRouteRef.current = true;
          exitCallbackRef.current = startExit;

          // Safety fallback in case navigation stays on the same path or takes > 4s
          const safetyTimer = window.setTimeout(() => {
            if (waitingForRouteRef.current) {
              waitingForRouteRef.current = false;
              exitCallbackRef.current = null;
              startExit();
            }
          }, 4000);
          timerIdsRef.current.push(safetyTimer);
          return;
        }

        const holdTimer = window.setTimeout(startExit, timing.holdMs);
        timerIdsRef.current.push(holdTimer);
      }, timing.enterMs);

      timerIdsRef.current = [enterTimer];
      animateRange(0.0, 0.4, timing.enterMs, () => undefined);
    },
    [animateRange, clearTimers],
  );

  const contextValue = useMemo(
    () => ({ phase, triggerTransition }),
    [phase, triggerTransition],
  );

  return (
    <TransitionContext value={contextValue}>
      {children}
      {isOverlayActive && <HalftoneTransitionOverlay progress={progress} />}
    </TransitionContext>
  );
}

export function usePageTransition() {
  const context = useContext(TransitionContext);
  if (!context) {
    throw new Error(
      "usePageTransition must be used within a TransitionProvider",
    );
  }
  return context;
}
