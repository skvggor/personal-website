// @vitest-environment jsdom

import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import TextScramble from "@/components/textScramble/textScramble";

describe("TextScramble", () => {
  let frame: ((time: number) => void) | undefined;

  beforeEach(() => {
    frame = undefined;

    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
      frame = callback as (time: number) => void;

      return 1;
    });
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
    vi.spyOn(performance, "now").mockReturnValue(0);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("starts blank and reveals the text by the end", () => {
    const { container } = render(
      <TextScramble
        text="AB.C"
        duration={100}
      />,
    );

    expect(container.textContent).toBe("    ");

    act(() => {
      frame?.(50);
    });

    expect(container.textContent).not.toBe("    ");
    expect(container.textContent).toContain(".");

    act(() => {
      frame?.(100);
    });

    expect(container.textContent).toBe("AB.C");
  });

  it("waits for the delay before animating", () => {
    const { container } = render(
      <TextScramble
        text="AB"
        delay={1}
        duration={100}
      />,
    );

    act(() => {
      frame?.(500);
    });

    expect(container.textContent).toBe("  ");

    act(() => {
      frame?.(1500);
    });

    expect(container.textContent).toBe("AB");
  });

  it("cancels the pending frame on unmount", () => {
    const cancel = vi.fn();
    vi.stubGlobal("cancelAnimationFrame", cancel);

    const { unmount } = render(<TextScramble text="AB" />);
    unmount();

    expect(cancel).toHaveBeenCalledWith(1);
  });
});
