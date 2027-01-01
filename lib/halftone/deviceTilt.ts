import {
  adjustOrientationBaseline,
  type OrientationBaseline,
  orientationToPointer,
  type PointerTarget,
} from "./sceneMath";

interface DeviceOrientationConstructor {
  requestPermission?: () => Promise<"granted" | "denied">;
}

const DEFAULT_MAX_TILT_DEG = 16;

let cachedPermissionGranted = false;

export function resetDeviceTiltPermissionCache(): void {
  cachedPermissionGranted = false;
}

function extractUsableSample(
  beta: unknown,
  gamma: unknown,
): OrientationBaseline | null {
  if (
    typeof beta !== "number" ||
    typeof gamma !== "number" ||
    Number.isNaN(beta) ||
    Number.isNaN(gamma) ||
    (beta === 0 && gamma === 0)
  ) {
    return null;
  }
  return { beta, gamma };
}

export function subscribeDeviceTilt(
  onTilt: (target: PointerTarget) => void,
): () => void {
  if (typeof window === "undefined" || !("DeviceOrientationEvent" in window)) {
    return () => undefined;
  }

  let baseline: OrientationBaseline | null = null;
  let hasPrimaryEvent = false;
  let listening = false;
  let disposed = false;

  const processEvent = (event: DeviceOrientationEvent, isAbsolute: boolean) => {
    if (isAbsolute && hasPrimaryEvent) {
      return;
    }

    const sample = extractUsableSample(event.beta, event.gamma);
    if (!sample) {
      return;
    }

    if (!isAbsolute) {
      hasPrimaryEvent = true;
    }

    baseline = adjustOrientationBaseline(
      sample,
      baseline,
      DEFAULT_MAX_TILT_DEG,
    );
    const pointer = orientationToPointer(
      sample,
      baseline,
      DEFAULT_MAX_TILT_DEG,
    );
    if (pointer) {
      onTilt(pointer);
    }
  };

  const handleOrientation = (event: DeviceOrientationEvent) => {
    processEvent(event, false);
  };

  const handleAbsoluteOrientation = (event: Event) => {
    processEvent(event as DeviceOrientationEvent, true);
  };

  const attachSensors = () => {
    if (listening || disposed) {
      return;
    }
    listening = true;
    window.addEventListener("deviceorientation", handleOrientation, {
      passive: true,
    });
    window.addEventListener(
      "deviceorientationabsolute",
      handleAbsoluteOrientation,
      { passive: true },
    );
  };

  const detachSensors = () => {
    if (!listening) {
      return;
    }
    listening = false;
    window.removeEventListener("deviceorientation", handleOrientation);
    window.removeEventListener(
      "deviceorientationabsolute",
      handleAbsoluteOrientation,
    );
  };

  // Always attach immediately: works out of the box on Android and on iOS sessions
  // that already granted sensor access earlier.
  attachSensors();

  const OrientationEventCtor =
    window.DeviceOrientationEvent as unknown as DeviceOrientationConstructor;

  if (
    typeof OrientationEventCtor.requestPermission === "function" &&
    !cachedPermissionGranted
  ) {
    const requestOnGesture = () => {
      cleanupGestureListeners();
      OrientationEventCtor.requestPermission?.()
        .then((result) => {
          if (result === "granted") {
            cachedPermissionGranted = true;
            attachSensors();
          }
        })
        .catch(() => {
          // Ignore denied or unsupported sensor permission prompts
        });
    };

    const cleanupGestureListeners = () => {
      window.removeEventListener("touchend", requestOnGesture);
      window.removeEventListener("click", requestOnGesture);
      window.removeEventListener("pointerdown", requestOnGesture);
    };

    window.addEventListener("touchend", requestOnGesture, {
      once: true,
      passive: true,
    });
    window.addEventListener("click", requestOnGesture, {
      once: true,
      passive: true,
    });
    window.addEventListener("pointerdown", requestOnGesture, {
      once: true,
      passive: true,
    });

    return () => {
      disposed = true;
      cleanupGestureListeners();
      detachSensors();
    };
  }

  return () => {
    disposed = true;
    detachSensors();
  };
}
