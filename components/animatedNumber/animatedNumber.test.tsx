// @vitest-environment jsdom

import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AnimatedNumber from "@/components/animatedNumber/animatedNumber";

describe("AnimatedNumber", () => {
  let frame: ((time: number) => void) | undefined;

  beforeEach(() => {
    frame = undefined;

    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
      frame = callback as (time: number) => void;

      return 1;
    });
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("animates from zero to the target", () => {
    const { container } = render(
      <AnimatedNumber
        target={100}
        duration={100}
      />,
    );

    expect(container.textContent).toBe("0.0");

    act(() => {
      frame?.(0);
    });
    expect(container.textContent).toBe("0.0");

    act(() => {
      frame?.(50);
    });
    expect(Number(container.textContent)).toBeGreaterThan(0);

    act(() => {
      frame?.(100);
    });
    expect(container.textContent).toBe("100.0");
  });

  it("applies decimals and suffix", () => {
    const { container } = render(
      <AnimatedNumber
        target={5}
        duration={10}
        decimals={2}
        suffix=" km"
      />,
    );

    act(() => {
      frame?.(10);
    });

    act(() => {
      frame?.(20);
    });

    expect(container.textContent).toBe("5.00 km");
  });

  it("cancels the pending frame on unmount", () => {
    const cancel = vi.fn();
    vi.stubGlobal("cancelAnimationFrame", cancel);

    const { unmount } = render(<AnimatedNumber target={1} />);
    unmount();

    expect(cancel).toHaveBeenCalledWith(1);
  });
});
