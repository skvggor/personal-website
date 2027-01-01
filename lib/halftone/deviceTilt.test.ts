// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import { subscribeDeviceTilt } from "./deviceTilt";

function dispatchOrientation(beta: number | null, gamma: number | null) {
  const event = new Event("deviceorientation") as DeviceOrientationEvent;
  Object.defineProperty(event, "beta", { value: beta });
  Object.defineProperty(event, "gamma", { value: gamma });
  window.dispatchEvent(event);
}

describe("subscribeDeviceTilt", () => {
  const originalCtor = window.DeviceOrientationEvent;

  afterEach(() => {
    Object.defineProperty(window, "DeviceOrientationEvent", {
      configurable: true,
      writable: true,
      value: originalCtor,
    });
    vi.restoreAllMocks();
  });

  it("calibrates on first valid reading and emits normalized tilt deltas", () => {
    Object.defineProperty(window, "DeviceOrientationEvent", {
      configurable: true,
      writable: true,
      value: class MockOrientationEvent {},
    });

    const received: Array<{ x: number; y: number }> = [];
    const unsubscribe = subscribeDeviceTilt((pt) => received.push(pt));

    dispatchOrientation(null, null);
    expect(received).toHaveLength(0);

    dispatchOrientation(50, 0);
    dispatchOrientation(38, 12);
    expect(received).toEqual([
      { x: 0, y: 0 },
      { x: 0.5, y: 0.5 },
    ]);

    unsubscribe();
    dispatchOrientation(20, 24);
    expect(received).toHaveLength(2);
  });

  it("requests permission on first pointerdown when iOS requestPermission API is present", async () => {
    const requestPermission = vi.fn().mockResolvedValue("granted");
    Object.defineProperty(window, "DeviceOrientationEvent", {
      configurable: true,
      writable: true,
      value: { requestPermission },
    });

    const received: Array<{ x: number; y: number }> = [];
    const unsubscribe = subscribeDeviceTilt((pt) => received.push(pt));

    window.dispatchEvent(new Event("pointerdown"));
    await Promise.resolve();
    await Promise.resolve();

    expect(requestPermission).toHaveBeenCalledTimes(1);

    dispatchOrientation(40, 0);
    dispatchOrientation(40, 24);
    expect(received).toEqual([
      { x: 0, y: 0 },
      { x: 1, y: 0 },
    ]);

    unsubscribe();
  });

  it("handles rejected permission prompts safely", async () => {
    const requestPermission = vi.fn().mockRejectedValue(new Error("denied"));
    Object.defineProperty(window, "DeviceOrientationEvent", {
      configurable: true,
      writable: true,
      value: { requestPermission },
    });

    const received: Array<{ x: number; y: number }> = [];
    const unsubscribe = subscribeDeviceTilt((pt) => received.push(pt));

    window.dispatchEvent(new Event("pointerdown"));
    await Promise.resolve();
    await Promise.resolve();

    dispatchOrientation(40, 20);
    expect(received).toHaveLength(0);
    unsubscribe();
  });
});
