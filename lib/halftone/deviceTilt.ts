import {
  type OrientationBaseline,
  orientationToPointer,
  type PointerTarget,
} from "./sceneMath";

interface DeviceOrientationConstructor {
  requestPermission?: () => Promise<"granted" | "denied">;
}

export function subscribeDeviceTilt(
  onTilt: (target: PointerTarget) => void,
): () => void {
  if (typeof window === "undefined" || !("DeviceOrientationEvent" in window)) {
    return () => undefined;
  }

  let baseline: OrientationBaseline | null = null;
  let listening = false;
  let disposed = false;

  const handleOrientation = (event: DeviceOrientationEvent) => {
    const { beta, gamma } = event;
    if (
      typeof beta !== "number" ||
      typeof gamma !== "number" ||
      Number.isNaN(beta) ||
      Number.isNaN(gamma)
    ) {
      return;
    }

    baseline ??= { beta, gamma };
    const pointer = orientationToPointer({ beta, gamma }, baseline);
    if (pointer) {
      onTilt(pointer);
    }
  };

  const attachSensor = () => {
    if (listening || disposed) {
      return;
    }
    listening = true;
    window.addEventListener("deviceorientation", handleOrientation, {
      passive: true,
    });
  };

  const OrientationEventCtor =
    window.DeviceOrientationEvent as unknown as DeviceOrientationConstructor;

  if (typeof OrientationEventCtor.requestPermission === "function") {
    const requestOnGesture = () => {
      OrientationEventCtor.requestPermission?.()
        .then((result) => {
          if (result === "granted") {
            attachSensor();
          }
        })
        .catch(() => {
          // Ignore denied or unsupported sensor permission prompts
        });
    };

    window.addEventListener("pointerdown", requestOnGesture, {
      once: true,
      passive: true,
    });

    return () => {
      disposed = true;
      window.removeEventListener("pointerdown", requestOnGesture);
      if (listening) {
        window.removeEventListener("deviceorientation", handleOrientation);
      }
    };
  }

  attachSensor();

  return () => {
    disposed = true;
    if (listening) {
      window.removeEventListener("deviceorientation", handleOrientation);
    }
  };
}
