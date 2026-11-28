// @vitest-environment jsdom

import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  TransitionProvider,
  usePageTransition,
} from "@/lib/transition/context";

function PhaseProbe() {
  const { phase, triggerTransition } = usePageTransition();

  return (
    <div>
      <span data-testid="phase">{phase}</span>
      <button
        type="button"
        onClick={() => triggerTransition(() => screen.getByTestId("phase"))}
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
  });

  it("starts idle", () => {
    render(
      <TransitionProvider>
        <PhaseProbe />
      </TransitionProvider>,
    );

    expect(screen.getByTestId("phase").textContent).toBe("idle");
  });

  it("runs the phases in order", () => {
    vi.useFakeTimers();

    render(
      <TransitionProvider>
        <PhaseProbe />
      </TransitionProvider>,
    );

    act(() => {
      screen.getByRole("button").click();
    });
    expect(screen.getByTestId("phase").textContent).toBe("fadeOut");

    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(screen.getByTestId("phase").textContent).toBe("loader");

    act(() => {
      vi.advanceTimersByTime(800);
    });
    expect(screen.getByTestId("phase").textContent).toBe("fadeIn");

    act(() => {
      vi.advanceTimersByTime(500);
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
        <PhaseProbe />
      </TransitionProvider>,
    );

    act(() => {
      screen.getByRole("button").click();
      screen.getByRole("button").click();
      vi.advanceTimersByTime(400);
    });

    expect(screen.getByTestId("phase").textContent).toBe("loader");
  });
});
