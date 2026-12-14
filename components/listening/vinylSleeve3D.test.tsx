// @vitest-environment jsdom

import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_COVER_ART } from "@/components/listening/coverArtImage";
import VinylSleeve3D, {
  resolveSameOriginTextureUrl,
} from "@/components/listening/vinylSleeve3D";
import { LanguageProvider } from "@/lib/i18n/context";

let shouldThrowWebGL = false;
let textureLoadBehavior: "success" | "fallback" | "fail-all" = "success";
const renderSpy = vi.fn();
const disposeSpy = vi.fn();
const setSizeSpy = vi.fn();
const loadUrls: string[] = [];

vi.mock("three", () => {
  class WebGLRenderer {
    domElement: HTMLCanvasElement;
    outputColorSpace = "";
    toneMapping = 0;
    toneMappingExposure = 1;
    capabilities = { getMaxAnisotropy: () => 8 };

    constructor() {
      if (shouldThrowWebGL) {
        throw new Error("WebGL unavailable");
      }
      this.domElement = document.createElement("canvas");
      this.domElement.getBoundingClientRect = () =>
        ({
          left: 0,
          top: 0,
          width: 240,
          height: 240,
          right: 240,
          bottom: 240,
          x: 0,
          y: 0,
          toJSON: () => ({}),
        }) as DOMRect;
    }

    setPixelRatio() {}
    setSize(w: number, h: number) {
      setSizeSpy(w, h);
    }
    render() {
      renderSpy();
    }
    dispose() {
      disposeSpy();
    }
  }

  class Scene {
    environment: unknown = null;
    environmentIntensity = 1;
    add() {}
  }

  class PMREMGenerator {
    fromScene() {
      return { texture: { dispose: vi.fn() }, dispose: vi.fn() };
    }
    dispose() {}
  }

  class PerspectiveCamera {
    aspect = 1;
    position = { set: vi.fn() };
    updateProjectionMatrix = vi.fn();
  }

  class HemisphereLight {}
  class DirectionalLight {
    position = { set: vi.fn() };
  }

  class CanvasTexture {
    colorSpace = "";
    anisotropy = 1;
    dispose = vi.fn();
  }

  class PlaneGeometry {
    dispose = vi.fn();
  }
  class BoxGeometry {
    dispose = vi.fn();
  }

  class MeshBasicMaterial {
    dispose = vi.fn();
  }
  class MeshStandardMaterial {
    dispose = vi.fn();
  }
  class MeshPhysicalMaterial {
    map: unknown = null;
    needsUpdate = false;
    dispose = vi.fn();
  }

  class Mesh {
    position = { x: 0, y: 0, z: 0, set: vi.fn() };
    rotation = { x: 0, y: 0, z: 0 };
  }

  class TextureLoader {
    load(
      url: string,
      onLoad?: (texture: {
        colorSpace: string;
        anisotropy: number;
        needsUpdate: boolean;
        dispose: () => void;
      }) => void,
      _onProgress?: unknown,
      onError?: () => void,
    ) {
      loadUrls.push(url);
      const mockTexture = {
        colorSpace: "",
        anisotropy: 1,
        needsUpdate: false,
        dispose: vi.fn(),
      };

      if (textureLoadBehavior === "success") {
        onLoad?.(mockTexture);
        return;
      }

      if (textureLoadBehavior === "fallback" && url !== DEFAULT_COVER_ART) {
        onError?.();
        return;
      }

      if (textureLoadBehavior === "fail-all") {
        onError?.();
        return;
      }

      onLoad?.(mockTexture);
    }
  }

  return {
    WebGLRenderer,
    Scene,
    PMREMGenerator,
    PerspectiveCamera,
    HemisphereLight,
    DirectionalLight,
    CanvasTexture,
    PlaneGeometry,
    BoxGeometry,
    MeshBasicMaterial,
    MeshStandardMaterial,
    MeshPhysicalMaterial,
    Mesh,
    TextureLoader,
    SRGBColorSpace: "srgb",
    ACESFilmicToneMapping: 4,
  };
});

vi.mock("three/examples/jsm/environments/RoomEnvironment.js", () => ({
  RoomEnvironment: class RoomEnvironment {
    dispose = vi.fn();
  },
}));

describe("resolveSameOriginTextureUrl", () => {
  it("resolves empty, local, data, blob, and remote URLs", () => {
    expect(resolveSameOriginTextureUrl("")).toBe(DEFAULT_COVER_ART);
    expect(resolveSameOriginTextureUrl("/local.webp")).toBe("/local.webp");
    expect(resolveSameOriginTextureUrl("data:image/png;base64,abc")).toBe(
      "data:image/png;base64,abc",
    );
    expect(resolveSameOriginTextureUrl("blob:https://example.com/1")).toBe(
      "blob:https://example.com/1",
    );
    expect(
      resolveSameOriginTextureUrl(
        "https://lastfm.freetls.fastly.net/i/u/300x300/cover.jpg",
      ),
    ).toBe(
      "/_next/image?url=https%3A%2F%2Flastfm.freetls.fastly.net%2Fi%2Fu%2F300x300%2Fcover.jpg&w=640&q=75",
    );
  });
});

describe("VinylSleeve3D", () => {
  beforeEach(() => {
    shouldThrowWebGL = false;
    textureLoadBehavior = "success";
    renderSpy.mockClear();
    disposeSpy.mockClear();
    setSizeSpy.mockClear();
    loadUrls.length = 0;

    const fakeGradient = { addColorStop: vi.fn() };
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      fillStyle: "",
      strokeStyle: "",
      lineWidth: 1,
      filter: "",
      fillRect: vi.fn(),
      clearRect: vi.fn(),
      strokeRect: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      createLinearGradient: () => fakeGradient,
      createRadialGradient: () => fakeGradient,
    } as unknown as CanvasRenderingContext2D);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("renders the 3D canvas, handles pointer tilt, resize, and cleans up on unmount", async () => {
    let resizeCallback: ResizeObserverCallback | null = null;
    vi.stubGlobal(
      "ResizeObserver",
      class MockResizeObserver {
        constructor(cb: ResizeObserverCallback) {
          resizeCallback = cb;
        }
        observe = vi.fn();
        disconnect = vi.fn();
      },
    );

    const rafCallbacks: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
      rafCallbacks.push(cb);
      return rafCallbacks.length;
    });
    vi.stubGlobal("cancelAnimationFrame", vi.fn());

    const { container, unmount } = render(
      <LanguageProvider>
        <VinylSleeve3D
          src="https://lastfm.freetls.fastly.net/i/u/300x300/cover.jpg"
          previewSrc="https://lastfm.freetls.fastly.net/i/u/174s/cover.jpg"
          alt="Cover art for Feather"
          shouldReduceMotion={false}
        />
      </LanguageProvider>,
    );

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    const canvas = container.querySelector("canvas");
    expect(canvas).toBeTruthy();
    expect(loadUrls[0]).toContain("/_next/image?url=");
    expect(renderSpy).toHaveBeenCalled();

    act(() => {
      canvas?.dispatchEvent(
        new MouseEvent("pointermove", { clientX: 200, clientY: 40 }),
      );
      while (rafCallbacks.length > 0 && rafCallbacks.length < 200) {
        const next = rafCallbacks.shift();
        next?.(performance.now() + 50);
      }
      canvas?.dispatchEvent(new MouseEvent("pointerleave"));
      resizeCallback?.([], {} as ResizeObserver);
    });

    expect(setSizeSpy).toHaveBeenCalled();

    unmount();
    expect(disposeSpy).toHaveBeenCalledTimes(1);
  });

  it("falls back to default cover art when remote texture fails", async () => {
    textureLoadBehavior = "fallback";

    render(
      <LanguageProvider>
        <VinylSleeve3D
          src="https://lastfm.freetls.fastly.net/i/u/300x300/missing.jpg"
          alt="Cover art for Missing"
          shouldReduceMotion={true}
        />
      </LanguageProvider>,
    );

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(loadUrls).toContain(DEFAULT_COVER_ART);
  });

  it("handles fallback failure gracefully without hanging in loading state", async () => {
    textureLoadBehavior = "fail-all";

    render(
      <LanguageProvider>
        <VinylSleeve3D
          src={DEFAULT_COVER_ART}
          alt="Cover art for Broken"
          shouldReduceMotion={true}
        />
      </LanguageProvider>,
    );

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(screen.queryByRole("status")).toBeNull();
  });

  it("falls back to 2D CoverArtImage when WebGL initialization fails", async () => {
    shouldThrowWebGL = true;

    render(
      <LanguageProvider>
        <VinylSleeve3D
          src="https://lastfm.freetls.fastly.net/i/u/300x300/cover.jpg"
          previewSrc="https://lastfm.freetls.fastly.net/i/u/174s/cover.jpg"
          alt="Cover art for Fallback"
          shouldReduceMotion={false}
        />
      </LanguageProvider>,
    );

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(screen.getByAltText("Cover art for Fallback")).toBeTruthy();
  });
});
