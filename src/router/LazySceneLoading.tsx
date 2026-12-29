import { Suspense, useLayoutEffect, useRef, useState, type ReactNode, type Ref } from "react";
import SceneLoading from "../components/SceneLoading";
import { desktopCanvas, fitScene, getCandyCanvas, getVoteCanvas, touchCanvas } from "../lib/sceneCanvas";
import { RouteSceneLoadingContext } from "../lib/useRouteSceneLoading";
import { useLoadingReturnFocus } from "../lib/useLoadingReturnFocus";

type Scene = "xiaoyi" | "candy" | "vote";

const sceneSurround = { xiaoyi: "#000", candy: "#050d0f", vote: "#1f2b42" };
const sceneBack = {
  xiaoyi: ".xiao-yi-page__back",
  candy: ".candy-entrance-scene [data-return-feedback]",
  vote: ".school-vote-back",
};

function LoadingCanvas({ scene, backRef }: { scene: Scene; backRef: Ref<HTMLButtonElement> }) {
  const viewport = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const element = viewport.current;
    if (!element) return;

    const measure = () => {
      const { width, height } = element.getBoundingClientRect();
      setSize({ width, height });
    };

    const observer = new ResizeObserver(measure);
    measure();
    observer.observe(element);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  const { width, height } = size;
  const xiaoCanvas = window.matchMedia("(max-width: 1024px)").matches ? touchCanvas : desktopCanvas;
  const candyCanvas = getCandyCanvas(window.innerWidth, window.innerHeight);
  const canvas = scene === "candy"
    ? { ...candyCanvas, height: candyCanvas.entranceHeight }
    : scene === "vote"
      ? getVoteCanvas(window.innerWidth, window.innerHeight)
      : { ...xiaoCanvas, scale: fitScene(width, height, xiaoCanvas) };
  const canvasWidth = canvas.width * canvas.scale;
  const canvasHeight = canvas.height * canvas.scale;
  const slotHeight = scene === "candy" ? candyCanvas.height * candyCanvas.scale : canvasHeight;

  return (
    <div ref={viewport} className="fixed inset-0 z-30 h-dvh" style={{ backgroundColor: sceneSurround[scene] }}>
      {width > 0 && height > 0 && (
        <SceneLoading backRef={backRef} style={{
          width: canvasWidth,
          height: canvasHeight,
          left: (width - canvasWidth) / 2,
          top: (height - slotHeight) / 2,
        }} />
      )}
    </div>
  );
}

export default function LazySceneLoading({ scene, children }: { scene: Scene; children: ReactNode }) {
  const [pending, setPending] = useState(true);
  const backRef = useLoadingReturnFocus(pending, sceneBack[scene]);
  return (
    <RouteSceneLoadingContext.Provider value={setPending}>
      <Suspense fallback={null}>{children}</Suspense>
      {pending && <LoadingCanvas scene={scene} backRef={backRef} />}
    </RouteSceneLoadingContext.Provider>
  );
}
