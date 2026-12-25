import { useLayoutEffect, useRef, useState } from "react";

export const PC_SCENE_MEDIA = "(width > 1024px)";
type Status = "pending" | "ready" | "unavailable";

export function useSceneBackground(source: string | null) {
  const imageRef = useRef<HTMLImageElement>(null);
  const [state, setState] = useState<{ source: string | null; status: Status }>({ source, status: "pending" });

  if (state.source !== source) setState({ source, status: "pending" });

  useLayoutEffect(() => {
    const image = imageRef.current;
    if (!source || !image) return;

    const expectedSrc = new URL(source, image.baseURI).href;
    let observing = true;
    let decoding = false;

    function settle(status: Status) {
      if (!observing) return;
      setState({ source, status });
    }

    function handleError() {
      if (!image?.currentSrc || image.currentSrc === expectedSrc) settle("unavailable");
    }

    const handleLoad = () => {
      // A picture can still report the previous candidate during a resize.
      if (decoding || image.currentSrc !== expectedSrc) return;
      decoding = true;
      void image.decode().then(() => {
        if (image.currentSrc === expectedSrc) settle("ready");
      }, handleError);
    };

    image.addEventListener("load", handleLoad);
    image.addEventListener("error", handleError);
    if (image.complete && image.currentSrc === expectedSrc) {
      if (image.naturalWidth > 0) handleLoad();
      else handleError();
    }

    return () => {
      observing = false;
      image.removeEventListener("load", handleLoad);
      image.removeEventListener("error", handleError);
    };
  }, [source]);

  const status = state.source === source ? state.status : "pending";
  const pending = source !== null && status === "pending";
  const showBackground = source === null || status === "ready";

  return {
    pending,
    showBackground,
    backgroundProps: { ref: imageRef, "data-scene-hidden": !showBackground || undefined },
    entranceProps: { inert: pending || undefined, "data-scene-hidden": pending || undefined },
  };
}
