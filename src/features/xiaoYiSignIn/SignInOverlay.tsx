import type { SignInAwardListView } from "./useSignInAwardList";
import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode, type RefObject } from "react";
import SignInBoard, { type SignInCalendarBinding, type FormalSignInBinding } from "./SignInBoard";
import DrawCardOverlay from "./DrawCardOverlay";
import type { SignInAddResponse } from "./sign-in-add";
import type { SignInStatView } from "./useSignInStat";
import type { SignInQuoteView } from "./useSignInQuote";
import { BOARD_HEIGHT, BOARD_WIDTH, readBoardScale, subscribeToViewport } from "./sign-in-viewport";
import "./sign-in.css";

import type { SignInAwardClaim } from "./useSignInAwardGet";

type SignInOverlayProps = {
  rewardAnchorRef?: RefObject<HTMLDivElement | null>;
  sceneRef?: RefObject<HTMLDivElement | null>;
  touchSceneScale?: number;
  awardClaim?: SignInAwardClaim;
  onOpenAward?: (awardId: number) => void;
  open: boolean;
  pointerOpened?: boolean;
  onKeyboardNavigation?: () => void;
  onClose: () => void;
  children?: ReactNode;
  statView: SignInStatView;
  awardListView: SignInAwardListView;
  quoteView?: SignInQuoteView;
  quoteResult?: SignInAddResponse | null;
  calendar: SignInCalendarBinding;
  signIn: FormalSignInBinding;
  drawResult?: SignInAddResponse | null;
  onDismissDraw?: () => void;
};

function isOutsidePanel(
  panel: HTMLElement,
  clientX: number,
  clientY: number,
) {
  const bounds = panel.getBoundingClientRect();

  return (
    clientX < bounds.left ||
    clientX > bounds.right ||
    clientY < bounds.top ||
    clientY > bounds.bottom
  );
}

function readSignInBoardScale() {
  const viewportScale = readBoardScale();
  if (viewportScale === null) return null;

  // A1 fills the layout viewport: 100% width and 100dvh height.
  const viewportWidth = document.documentElement.clientWidth;
  const viewportHeight = window.innerHeight;
  if (
    !Number.isFinite(viewportWidth) ||
    !Number.isFinite(viewportHeight) ||
    viewportWidth <= 0 ||
    viewportHeight <= 0
  ) return 0;

  return Math.min(1, viewportWidth / BOARD_WIDTH, viewportHeight / BOARD_HEIGHT);
}

function SignInOverlay({ rewardAnchorRef, sceneRef, touchSceneScale, open, pointerOpened, onKeyboardNavigation, onClose, children, statView, awardListView, awardClaim, onOpenAward, quoteView, quoteResult, calendar, signIn, drawResult, onDismissDraw }: SignInOverlayProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const backdropPressRef = useRef(false);
  const closeRequestedRef = useRef(false);
  const titleId = useId();
  const viewportBoardScale = useSyncExternalStore(subscribeToViewport, readSignInBoardScale);
  const [sceneBounds, setSceneBounds] = useState<{ left: number; top: number; width: number; height: number } | null>(null);
  const [hasOpened, setHasOpened] = useState(open);
  const boardScale = sceneRef && viewportBoardScale !== null && sceneBounds
    ? sceneBounds.width / 1920 : viewportBoardScale;
  const mobile = viewportBoardScale === null;
  const touchScale = mobile ? touchSceneScale ?? null : null;
  const pcSceneBounds = mobile ? null : sceneBounds;
  const activeDrawResult = open && onDismissDraw ? drawResult : null;

  if (open && !hasOpened) setHasOpened(true);

  useLayoutEffect(() => {
    const scene = sceneRef?.current;
    if (!scene || !open || mobile) return;
    const measure = () => {
      const { left, top, width, height } = scene.getBoundingClientRect();
      setSceneBounds({ left, top, width, height });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(scene);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [open, sceneRef, mobile]);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    backdropPressRef.current = false;
    closeRequestedRef.current = false;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }

    return () => {
      backdropPressRef.current = false;
      if (dialog.open) dialog.close();
    };
  }, [open]);

  function requestClose() {
    if (!open || closeRequestedRef.current) return;

    closeRequestedRef.current = true;
    onClose();
  }

  function isSceneBackdrop(dialog: HTMLDialogElement, clientX: number, clientY: number) {
    const panel = sceneRef || mobile ? boardRef.current : dialog;
    const scene = touchScale !== null ? dialog : sceneRef?.current;
    return panel !== null &&
      ((!sceneRef && touchScale === null) || (scene != null && !isOutsidePanel(scene, clientX, clientY))) &&
      isOutsidePanel(panel, clientX, clientY);
  }

  const signInDialog = (
    <dialog
      ref={dialogRef}
      className="xiao-yi-sign-in-dialog"
      data-pointer-opened={pointerOpened || undefined}
      onKeyDownCapture={(event) => {
        if (event.key === "Tab") onKeyboardNavigation?.();
      }}
      data-pc-fit={boardScale !== null ? true : undefined}
      data-mobile={boardScale === null ? true : undefined}
      data-scene={sceneRef || touchScale !== null ? true : undefined}
      data-native-center={touchScale !== null ? true : undefined}
      style={touchScale !== null ? { width: 667 * touchScale, height: 375 * touchScale }
        : !sceneRef && boardScale !== null ? { width: BOARD_WIDTH * boardScale } : undefined}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onClose={(event) => {
        // close events are queued: an earlier cleanup may have already reopened.
        if (!event.currentTarget.open) {
          requestClose();
        }
      }}
      onPointerDownCapture={(event) => {
        backdropPressRef.current =
          event.isPrimary &&
          event.button === 0 &&
          isSceneBackdrop(event.currentTarget, event.clientX, event.clientY);
      }}
      onPointerCancel={() => {
        backdropPressRef.current = false;
      }}
      onClick={(event) => {
        const clickedBackdrop =
          backdropPressRef.current &&
          isSceneBackdrop(event.currentTarget, event.clientX, event.clientY);

        backdropPressRef.current = false;
        if (clickedBackdrop) requestClose();
      }}
    >
      <div className="xiao-yi-sign-in-shell" style={sceneRef && pcSceneBounds ? {
        left: pcSceneBounds.left, top: pcSceneBounds.top, width: pcSceneBounds.width, height: pcSceneBounds.height,
      } as CSSProperties : undefined}>
        <div
          className="xiao-yi-sign-in-viewport"
          ref={rewardAnchorRef}
          role="region"
          aria-label={boardScale !== null ? "签到板内容" : "签到板内容，可滚动查看"}
          style={boardScale !== null ? { height: BOARD_HEIGHT * boardScale, ...(sceneRef ? { width: BOARD_WIDTH * boardScale } : {}) } : touchScale !== null ? { width: 448 * touchScale, height: 248.5 * touchScale } : undefined}
          tabIndex={0}
        >
          <div
            ref={boardRef}
            className="xiao-yi-sign-in-scale-layer"
            style={
              boardScale !== null
                ? {
                    width: BOARD_WIDTH,
                    height: BOARD_HEIGHT,
                    transform: `scale(${boardScale})`,
                  }
                : touchScale !== null ? { transform: `scale(${touchScale})` } : undefined
            }
          >
            {hasOpened && <SignInBoard titleId={titleId} mobile={boardScale === null} statView={statView} awardListView={awardListView} awardClaim={awardClaim} onOpenAward={onOpenAward} quoteView={quoteView} quoteResult={quoteResult} calendar={calendar} signIn={signIn} />}
          </div>
        </div>
        {children}
      </div>
    </dialog>
  );

  return (
    <>
      {signInDialog}
      {activeDrawResult && onDismissDraw && (
        <DrawCardOverlay result={activeDrawResult} open onCollect={onDismissDraw} onDismiss={onDismissDraw} sceneBounds={pcSceneBounds} sceneScale={boardScale} touchSceneScale={touchSceneScale} />
      )}
    </>
  );
}

export default SignInOverlay;
