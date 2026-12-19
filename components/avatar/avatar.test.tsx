// @vitest-environment jsdom

import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LanguageProvider } from "@/lib/i18n/context";
import { TransitionProvider } from "@/lib/transition/context";
import Avatar from "./avatar";

const pushMock = vi.fn();
const prefetchMock = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => "/home",
  useRouter: () => ({
    push: pushMock,
    prefetch: prefetchMock,
  }),
}));

function renderAvatar() {
  return render(
    <TransitionProvider>
      <LanguageProvider>
        <Avatar />
      </LanguageProvider>
    </TransitionProvider>,
  );
}

describe("Avatar", () => {
  beforeEach(() => {
    pushMock.mockReset();
    prefetchMock.mockReset();

    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation(() => ({
        matches: true,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    });

    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
      () => null,
    );
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders the pixelated avatar canvas for Marcos Lima", () => {
    const { getByLabelText } = renderAvatar();
    const canvas = getByLabelText("Marcos Lima") as HTMLCanvasElement;
    expect(canvas.tagName).toBe("CANVAS");
    expect(canvas.style.imageRendering).toBe("pixelated");
  });

  it("shows the pixelated Wow! tooltip on hover and focus, and hides it on leave and blur", () => {
    const { container, getByRole } = renderAvatar();
    const button = getByRole("button");
    const tooltip = container.querySelector('[role="tooltip"]');

    expect(tooltip?.getAttribute("aria-hidden")).toBe("true");
    expect(tooltip?.textContent).toContain("Wow!");

    fireEvent.pointerEnter(button);
    expect(tooltip?.getAttribute("aria-hidden")).toBe("false");
    expect(prefetchMock).toHaveBeenCalledWith("/");

    fireEvent.pointerLeave(button);
    expect(tooltip?.getAttribute("aria-hidden")).toBe("true");

    fireEvent.focus(button);
    expect(tooltip?.getAttribute("aria-hidden")).toBe("false");

    fireEvent.blur(button);
    expect(tooltip?.getAttribute("aria-hidden")).toBe("true");
  });

  it("hides the tooltip and triggers the route transition on click", () => {
    vi.useFakeTimers();
    const { container, getByRole } = renderAvatar();
    const button = getByRole("button") as HTMLButtonElement;
    const tooltip = container.querySelector('[role="tooltip"]');

    fireEvent.pointerEnter(button);
    expect(tooltip?.getAttribute("aria-hidden")).toBe("false");

    act(() => {
      fireEvent.click(button);
    });
    expect(tooltip?.getAttribute("aria-hidden")).toBe("true");

    act(() => {
      vi.advanceTimersByTime(640);
    });
    expect(pushMock).toHaveBeenCalledWith("/");
    vi.useRealTimers();
  });
});
