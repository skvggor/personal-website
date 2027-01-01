// @vitest-environment jsdom

import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let shouldThrowWebGL = false;
const renderSpy = vi.fn();
const setSizeSpy = vi.fn();
const disposeSpy = vi.fn();

vi.mock("three", async () => {
  const actual = await vi.importActual<typeof import("three")>("three");

  class MockWebGLRenderer {
    domElement = document.createElement("canvas");

    constructor() {
      if (shouldThrowWebGL) {
        throw new Error("WebGL unavailable");
      }
    }

    setPixelRatio = vi.fn();
    setSize = setSizeSpy;
    render = renderSpy;
    dispose = disposeSpy;
  }

  return {
    ...actual,
    WebGLRenderer: MockWebGLRenderer,
  };
});

import HalftoneTransitionOverlay from "./halftoneTransitionOverlay";

describe("HalftoneTransitionOverlay", () => {
  let frames: FrameRequestCallback[];

  beforeEach(() => {
    shouldThrowWebGL = false;
    renderSpy.mockClear();
    setSizeSpy.mockClear();
    disposeSpy.mockClear();
    frames = [];

    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      frames.push(cb);
      return frames.length;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(vi.fn());
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders the WebGL halftone curtain, updates progress, handles resize, and disposes", () => {
    const { container, rerender, unmount } = render(
      <HalftoneTransitionOverlay progress={0.2} />,
    );

    expect(container.querySelector("canvas")).not.toBeNull();
    expect(frames.length).toBe(1);

    frames[0](performance.now() + 16);
    expect(renderSpy).toHaveBeenCalledTimes(1);

    rerender(<HalftoneTransitionOverlay progress={0.5} />);

    window.dispatchEvent(new Event("resize"));
    expect(setSizeSpy).toHaveBeenCalledTimes(2);

    unmount();
    expect(disposeSpy).toHaveBeenCalledTimes(1);
    expect(container.querySelector("canvas")).toBeNull();
  });

  it("degrades silently when WebGL context creation fails", () => {
    shouldThrowWebGL = true;
    const { container } = render(<HalftoneTransitionOverlay progress={0.3} />);
    expect(container.querySelector("canvas")).toBeNull();
  });
});
