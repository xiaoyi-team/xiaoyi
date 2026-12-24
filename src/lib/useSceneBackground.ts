import { useCallback, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

export const PC_SCENE_MEDIA = "(width > 1024px)";
const BACKGROUND_WAIT_LIMIT = 12_000;
type Status = "pending" | "ready" | "unavailable";

export function useSceneBackground(onDesktop: string | boolean = PC_SCENE_MEDIA) {
  const media = useMemo(
    () => typeof onDesktop === "string" ? window.matchMedia(onDesktop) : null,
    [onDesktop],
  );
  const subscribe = useCallback((listener: () => void) => {
    media?.addEventListener("change", listener);
    return () => media?.removeEventListener("change", listener);
  }, [media]);
  const enabled = useSyncExternalStore(subscribe, () => media?.matches ?? (onDesktop === true));
  const imageRef = useRef<HTMLImageElement>(null);
  const [state, setState] = useState<{ enabled: boolean; status: Status }>({ enabled, status: "pending" });

  // A responsive source may have changed while coordination was disabled.
  if (state.enabled !== enabled) setState({ enabled, status: "pending" });

  useLayoutEffect(() => {
    const image = imageRef.current;
    if (!enabled || !image) return;

    let observing = true;
    // Bound the wait for controls. A slow image can still appear once decoded.
    const timeout = window.setTimeout(() => settle("unavailable"), BACKGROUND_WAIT_LIMIT);

    function settle(status: Status) {
      if (!observing) return;
      window.clearTimeout(timeout);
      setState({ enabled, status });
    }

    function handleError() {
      settle("unavailable");
    }

    const handleLoad = () => {
      // A picture can briefly report the Touch source during a resize to PC.
      if (image.currentSrc !== image.src) return;
      void image.decode().then(() => {
        if (image.currentSrc === image.src) settle("ready");
      }, handleError);
    };

    image.addEventListener("load", handleLoad);
    image.addEventListener("error", handleError);
    if (image.complete && image.currentSrc === image.src) {
      if (image.naturalWidth > 0) handleLoad();
      else handleError();
    }

    return () => {
      observing = false;
      window.clearTimeout(timeout);
      image.removeEventListener("load", handleLoad);
      image.removeEventListener("error", handleError);
    };
  }, [enabled]);

  const status = state.enabled === enabled ? state.status : "pending";
  const pending = enabled && status === "pending";
  const showBackground = !enabled || status === "ready";

  return {
    pending,
    showBackground,
    backgroundProps: { ref: imageRef, "data-scene-hidden": !showBackground || undefined },
    entranceProps: { inert: pending || undefined, "data-scene-hidden": pending || undefined },
  };
}
