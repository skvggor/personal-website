// @vitest-environment jsdom

import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const rendererControls = vi.hoisted(() => ({
  shouldThrow: false,
  instances: [] as Array<{
    setPixelRatio: ReturnType<typeof vi.fn>;
    setSize: ReturnType<typeof vi.fn>;
    render: ReturnType<typeof vi.fn>;
    dispose: ReturnType<typeof vi.fn>;
  }>,
  geometryDisposes: 0,
  materialDisposes: 0,
}));

vi.mock("three", async () => {
  const actual = await vi.importActual<typeof import("three")>("three");

  class MockWebGLRenderer {
    setPixelRatio = vi.fn();
    setSize = vi.fn();
    render = vi.fn();
    dispose = vi.fn();

    constructor() {
      if (rendererControls.shouldThrow) {
        throw new Error("WebGL unavailable");
      }
      rendererControls.instances.push(this);
    }
  }

  class MockPlaneGeometry extends actual.PlaneGeometry {
    override dispose() {
      rendererControls.geometryDisposes += 1;
      super.dispose();
    }
  }

  class MockShaderMaterial extends actual.ShaderMaterial {
    override dispose() {
      rendererControls.materialDisposes += 1;
      super.dispose();
    }
  }

  return {
    ...actual,
    WebGLRenderer: MockWebGLRenderer,
    PlaneGeometry: MockPlaneGeometry,
    ShaderMaterial: MockShaderMaterial,
  };
});

import EtherealBackground from "./etherealBackground";

const originalMatchMedia = window.matchMedia;

function mockMatchMedia(options: {
  coarse?: boolean;
  reducedMotion?: boolean;
}): void {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches:
        (query.includes("pointer: coarse") && Boolean(options.coarse)) ||
        (query.includes("prefers-reduced-motion") &&
          Boolean(options.reducedMotion)),
    })),
  });
}

afterEach(() => {
  cleanup();
  rendererControls.shouldThrow = false;
  rendererControls.instances.length = 0;
  rendererControls.geometryDisposes = 0;
  rendererControls.materialDisposes = 0;
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: originalMatchMedia,
  });
  Object.defineProperty(document, "hidden", {
    configurable: true,
    value: false,
  });
  vi.restoreAllMocks();
});

describe("EtherealBackground", () => {
  it("renders a Three.js fluid canvas, reacts to events, pauses when hidden, and disposes on unmount", () => {
    mockMatchMedia({ coarse: false, reducedMotion: false });
    const callbacks: FrameRequestCallback[] = [];
    const requestFrameSpy = vi
      .spyOn(window, "requestAnimationFrame")
      .mockImplementation((callback) => {
        callbacks.push(callback);
        return callbacks.length;
      });
    const cancelFrameSpy = vi
      .spyOn(window, "cancelAnimationFrame")
      .mockImplementation(() => {});

    const onPaletteChange = vi.fn();
    const { container, unmount } = render(
      <EtherealBackground onPaletteChange={onPaletteChange} />,
    );
    const canvas = container.querySelector("canvas");
    expect(canvas).not.toBeNull();
    expect(onPaletteChange).toHaveBeenCalledTimes(1);
    expect(rendererControls.instances).toHaveLength(1);

    const renderer = rendererControls.instances[0];
    expect(renderer.setPixelRatio).toHaveBeenCalled();
    expect(renderer.setSize).toHaveBeenCalled();
    expect(requestFrameSpy).toHaveBeenCalledTimes(1);

    window.dispatchEvent(
      new Event("pointermove", { bubbles: true }) as PointerEvent,
    );
    window.dispatchEvent(new Event("resize"));
    callbacks[0]?.(performance.now() + 16);
    expect(renderer.render).toHaveBeenCalledTimes(1);

    window.dispatchEvent(new Event("pointerleave"));

    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
    expect(cancelFrameSpy).toHaveBeenCalled();

    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: false,
    });
    document.dispatchEvent(new Event("visibilitychange"));
    expect(requestFrameSpy.mock.calls.length).toBeGreaterThanOrEqual(3);

    unmount();
    expect(renderer.dispose).toHaveBeenCalledTimes(1);
    expect(rendererControls.geometryDisposes).toBe(1);
    expect(rendererControls.materialDisposes).toBe(1);
  });

  it("renders a single static frame when prefers-reduced-motion is enabled", () => {
    mockMatchMedia({ coarse: true, reducedMotion: true });
    const requestFrameSpy = vi.spyOn(window, "requestAnimationFrame");

    render(<EtherealBackground />);

    expect(rendererControls.instances).toHaveLength(1);
    const renderer = rendererControls.instances[0];
    expect(renderer.render).toHaveBeenCalledTimes(1);
    expect(requestFrameSpy).not.toHaveBeenCalled();

    window.dispatchEvent(new Event("resize"));
    expect(renderer.render).toHaveBeenCalledTimes(2);

    document.dispatchEvent(new Event("visibilitychange"));
    expect(requestFrameSpy).not.toHaveBeenCalled();
  });

  it("falls back to a CSS radial gradient when WebGL initialization fails", () => {
    rendererControls.shouldThrow = true;
    mockMatchMedia({ coarse: false, reducedMotion: false });

    const { container } = render(<EtherealBackground />);

    expect(container.querySelector("canvas")).toBeNull();
    const fallback = container.firstElementChild as HTMLElement;
    expect(fallback).not.toBeNull();
    expect(fallback.style.background).toContain("radial-gradient");
  });
});
