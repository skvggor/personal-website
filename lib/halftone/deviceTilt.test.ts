// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  resetDeviceTiltPermissionCache,
  subscribeDeviceTilt,
} from "./deviceTilt";

function dispatchOrientation(
  beta: number | null,
  gamma: number | null,
  eventName:
    | "deviceorientation"
    | "deviceorientationabsolute" = "deviceorientation",
) {
  const event = new Event(eventName) as DeviceOrientationEvent;
  Object.defineProperty(event, "beta", { value: beta });
  Object.defineProperty(event, "gamma", { value: gamma });
  window.dispatchEvent(event);
}

describe("subscribeDeviceTilt", () => {
  const originalCtor = window.DeviceOrientationEvent;

  beforeEach(() => {
    resetDeviceTiltPermissionCache();
  });

  afterEach(() => {
    Object.defineProperty(window, "DeviceOrientationEvent", {
      configurable: true,
      writable: true,
      value: originalCtor,
    });
    vi.restoreAllMocks();
  });

  it("ignores null or zeroed initial readings and emits relative tilt deltas", () => {
    Object.defineProperty(window, "DeviceOrientationEvent", {
      configurable: true,
      writable: true,
      value: class MockOrientationEvent {},
    });

    const received: Array<{ x: number; y: number }> = [];
    const unsubscribe = subscribeDeviceTilt((pt) => received.push(pt));

    dispatchOrientation(null, null);
    dispatchOrientation(0, 0);
    expect(received).toHaveLength(0);

    dispatchOrientation(50, 0);
    dispatchOrientation(42, 8);
    expect(received).toEqual([
      { x: 0, y: 0 },
      { x: 0.5, y: 0.5 },
    ]);

    unsubscribe();
    dispatchOrientation(20, 16);
    expect(received).toHaveLength(2);
  });

  it("falls back to deviceorientationabsolute until primary events arrive", () => {
    Object.defineProperty(window, "DeviceOrientationEvent", {
      configurable: true,
      writable: true,
      value: class MockOrientationEvent {},
    });

    const received: Array<{ x: number; y: number }> = [];
    const unsubscribe = subscribeDeviceTilt((pt) => received.push(pt));

    dispatchOrientation(45, 0, "deviceorientationabsolute");
    dispatchOrientation(45, 8, "deviceorientationabsolute");
    expect(received).toEqual([
      { x: 0, y: 0 },
      { x: 0.5, y: 0 },
    ]);

    dispatchOrientation(45, 16, "deviceorientation");
    dispatchOrientation(45, -16, "deviceorientationabsolute");
    expect(received).toHaveLength(3);

    unsubscribe();
  });

  it("requests permission once on iOS gesture and caches grant across subscriptions", async () => {
    const requestPermission = vi.fn().mockResolvedValue("granted");
    Object.defineProperty(window, "DeviceOrientationEvent", {
      configurable: true,
      writable: true,
      value: { requestPermission },
    });

    const received: Array<{ x: number; y: number }> = [];
    const unsubscribe1 = subscribeDeviceTilt((pt) => received.push(pt));

    window.dispatchEvent(new Event("touchend"));
    await Promise.resolve();
    await Promise.resolve();

    expect(requestPermission).toHaveBeenCalledTimes(1);

    dispatchOrientation(40, 0);
    dispatchOrientation(40, 16);
    expect(received).toEqual([
      { x: 0, y: 0 },
      { x: 1, y: 0 },
    ]);
    unsubscribe1();

    const received2: Array<{ x: number; y: number }> = [];
    const unsubscribe2 = subscribeDeviceTilt((pt) => received2.push(pt));
    window.dispatchEvent(new Event("click"));
    await Promise.resolve();
    expect(requestPermission).toHaveBeenCalledTimes(1);

    dispatchOrientation(40, 0);
    expect(received2).toEqual([{ x: 0, y: 0 }]);
    unsubscribe2();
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

    expect(requestPermission).toHaveBeenCalledTimes(1);
    unsubscribe();
  });
});
