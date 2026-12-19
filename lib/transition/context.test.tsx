// @vitest-environment jsdom

import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  TransitionProvider,
  usePageTransition,
} from "@/lib/transition/context";

let mockPathname = "/home";

vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
}));

function PhaseProbe({ variant }: { readonly variant?: "language" | "route" }) {
  const { phase, triggerTransition } = usePageTransition();

  return (
    <div>
      <span data-testid="phase">{phase}</span>
      <button
        type="button"
        onClick={() =>
          triggerTransition(() => screen.getByTestId("phase"), { variant })
        }
      >
        transicionar
      </button>
    </div>
  );
}

describe("TransitionProvider", () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    mockPathname = "/home";
  });

  it("starts idle", () => {
    render(
      <TransitionProvider>
        <PhaseProbe />
      </TransitionProvider>,
    );

    expect(screen.getByTestId("phase").textContent).toBe("idle");
  });

  it("runs the language transition phases in order", () => {
    vi.useFakeTimers();

    render(
      <TransitionProvider>
        <PhaseProbe variant="language" />
      </TransitionProvider>,
    );

    act(() => {
      screen.getByRole("button").click();
    });
    expect(screen.getByTestId("phase").textContent).toBe("fadeOut");

    act(() => {
      vi.advanceTimersByTime(360);
    });
    expect(screen.getByTestId("phase").textContent).toBe("loader");

    act(() => {
      vi.advanceTimersByTime(180);
    });
    expect(screen.getByTestId("phase").textContent).toBe("fadeIn");

    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(screen.getByTestId("phase").textContent).toBe("idle");
  });

  it("throws when used outside the provider", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    expect(() => render(<PhaseProbe />)).toThrow(
      "usePageTransition must be used within a TransitionProvider",
    );
  });

  it("ignores a new transition while one is running", () => {
    vi.useFakeTimers();

    render(
      <TransitionProvider>
        <PhaseProbe variant="route" />
      </TransitionProvider>,
    );

    act(() => {
      screen.getByRole("button").click();
      screen.getByRole("button").click();
      vi.advanceTimersByTime(640);
    });

    expect(screen.getByTestId("phase").textContent).toBe("loader");
  });
});
