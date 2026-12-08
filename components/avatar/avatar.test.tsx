// @vitest-environment jsdom

import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LanguageProvider } from "@/lib/i18n/context";
import Avatar from "./avatar";

const pushMock = vi.fn();
const prefetchMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    prefetch: prefetchMock,
  }),
}));

function renderAvatar() {
  return render(
    <LanguageProvider>
      <Avatar />
    </LanguageProvider>,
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

  it("dissolves the avatar and navigates to the index on click", () => {
    const { container, getByRole } = renderAvatar();
    const button = getByRole("button") as HTMLButtonElement;
    const tooltip = container.querySelector('[role="tooltip"]');

    fireEvent.pointerEnter(button);
    expect(tooltip?.getAttribute("aria-hidden")).toBe("false");

    fireEvent.click(button);

    expect(button.disabled).toBe(true);
    expect(tooltip?.getAttribute("aria-hidden")).toBe("true");
    expect(pushMock).toHaveBeenCalledWith("/");
  });
});
