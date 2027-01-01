// @vitest-environment jsdom

import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_HALFTONE_CONFIG } from "@/lib/halftone/styles";

let shouldThrowWebGL = false;
let shouldRejectTextures = false;
const renderSpy = vi.fn();
const disposeRendererSpy = vi.fn();
const disposeTextureSpy = vi.fn();
const setSizeSpy = vi.fn();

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
    setClearColor = vi.fn();
    setSize = setSizeSpy;
    render = renderSpy;
    dispose = disposeRendererSpy;
  }

  class MockTextureLoader {
    loadAsync = vi.fn().mockImplementation(() => {
      if (shouldRejectTextures) {
        return Promise.reject(new Error("load failed"));
      }
      return Promise.resolve({
        colorSpace: "",
        minFilter: 0,
        magFilter: 0,
        wrapS: 0,
        wrapT: 0,
        generateMipmaps: true,
        needsUpdate: false,
        image: { width: 512, height: 512 },
        dispose: disposeTextureSpy,
      });
    });
  }

  return {
    ...actual,
    WebGLRenderer: MockWebGLRenderer,
    TextureLoader: MockTextureLoader,
  };
});

import HalftonePortrait3d from "./halftonePortrait3d";

describe("HalftonePortrait3d", () => {
  let frames: FrameRequestCallback[];
  let resizeCallback: (() => void) | null;

  beforeEach(() => {
    shouldThrowWebGL = false;
    shouldRejectTextures = false;
    renderSpy.mockClear();
    disposeRendererSpy.mockClear();
    disposeTextureSpy.mockClear();
    setSizeSpy.mockClear();
    frames = [];
    resizeCallback = null;

    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation(() => ({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    });

    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      frames.push(cb);
      return frames.length;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(vi.fn());

    vi.stubGlobal(
      "ResizeObserver",
      class MockResizeObserver {
        constructor(cb: () => void) {
          resizeCallback = cb;
        }
        observe = vi.fn();
        disconnect = vi.fn();
      },
    );
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("initializes Three.js scene, loads textures, syncs uniforms, animates, and disposes", async () => {
    const onReady = vi.fn();
    const { getByLabelText, rerender, unmount } = render(
      <HalftonePortrait3d
        config={{
          ...DEFAULT_HALFTONE_CONFIG,
          animateWave: true,
          autoRotate: true,
        }}
        alt="Marcos Lima"
        onReady={onReady}
      />,
    );

    const container = getByLabelText("Marcos Lima");
    expect(container.querySelector("canvas")).not.toBeNull();

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(onReady).toHaveBeenCalledTimes(1);

    fireEvent.pointerMove(container, { clientX: 120, clientY: 80 });
    fireEvent.pointerLeave(container);
    resizeCallback?.();
    expect(setSizeSpy).toHaveBeenCalled();

    rerender(
      <HalftonePortrait3d
        config={{ ...DEFAULT_HALFTONE_CONFIG, style: "wavelength" }}
        alt="Marcos Lima"
        onReady={onReady}
      />,
    );

    expect(frames.length).toBeGreaterThan(0);
    frames[0](performance.now() + 16);
    expect(renderSpy).toHaveBeenCalled();

    unmount();
    expect(disposeRendererSpy).toHaveBeenCalledTimes(1);
    expect(disposeTextureSpy).toHaveBeenCalledTimes(3);
  });

  it("handles WebGL unavailability and texture load errors gracefully", async () => {
    shouldThrowWebGL = true;
    const { getByLabelText, unmount } = render(
      <HalftonePortrait3d
        config={DEFAULT_HALFTONE_CONFIG}
        alt="Marcos Lima"
      />,
    );
    expect(getByLabelText("Marcos Lima").querySelector("canvas")).toBeNull();
    unmount();

    shouldThrowWebGL = false;
    shouldRejectTextures = true;
    const onReady = vi.fn();
    render(
      <HalftonePortrait3d
        config={DEFAULT_HALFTONE_CONFIG}
        alt="Marcos Lima"
        onReady={onReady}
      />,
    );

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(onReady).not.toHaveBeenCalled();
  });

  it("tracks window pointer events when trackWindowPointer is enabled", () => {
    const addSpy = vi.spyOn(window, "addEventListener");
    const removeSpy = vi.spyOn(window, "removeEventListener");

    const { getByLabelText, unmount } = render(
      <HalftonePortrait3d
        config={DEFAULT_HALFTONE_CONFIG}
        alt="Marcos Lima"
        trackWindowPointer
      />,
    );

    expect(addSpy).toHaveBeenCalledWith("pointermove", expect.any(Function), {
      passive: true,
    });

    const container = getByLabelText("Marcos Lima");
    fireEvent.pointerMove(container, { clientX: 50, clientY: 50 });
    fireEvent.pointerLeave(container);

    window.dispatchEvent(
      new MouseEvent("pointermove", { clientX: 200, clientY: 150 }),
    );
    document.dispatchEvent(new Event("mouseleave"));

    unmount();
    expect(removeSpy).toHaveBeenCalledWith("pointermove", expect.any(Function));
  });

  it("subscribes to device orientation tilt when enableDeviceTilt is enabled", () => {
    const originalCtor = window.DeviceOrientationEvent;
    Object.defineProperty(window, "DeviceOrientationEvent", {
      configurable: true,
      writable: true,
      value: class MockOrientationEvent {},
    });

    try {
      const { unmount } = render(
        <HalftonePortrait3d
          config={DEFAULT_HALFTONE_CONFIG}
          alt="Marcos Lima"
          enableDeviceTilt
        />,
      );

      const evt = new Event("deviceorientation") as DeviceOrientationEvent;
      Object.defineProperty(evt, "beta", { value: 45 });
      Object.defineProperty(evt, "gamma", { value: 12 });
      window.dispatchEvent(evt);

      expect(frames.length).toBeGreaterThan(0);
      frames[0](performance.now() + 16);
      expect(renderSpy).toHaveBeenCalled();

      unmount();
    } finally {
      Object.defineProperty(window, "DeviceOrientationEvent", {
        configurable: true,
        writable: true,
        value: originalCtor,
      });
    }
  });
});
