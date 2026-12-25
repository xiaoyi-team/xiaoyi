import { useCallback, useLayoutEffect, useRef } from "react";

export function useLoadingReturnFocus(loading: boolean, returnSelector: string) {
  const hadKeyboardFocus = useRef(false);
  const loadingBackRef = useCallback((button: HTMLButtonElement | null) => {
    if (!button) return;
    return () => {
      // React detaches this ref before removing the focused button from the DOM.
      hadKeyboardFocus.current =
        button === button.ownerDocument.activeElement && button.matches(":focus-visible");
    };
  }, []);

  useLayoutEffect(() => {
    if (loading || !hadKeyboardFocus.current) return;
    hadKeyboardFocus.current = false;
    if (document.activeElement !== document.body) return;

    const target = [...document.querySelectorAll<HTMLElement>(returnSelector)].find(
      (element) =>
        !element.closest("[inert]") &&
        element.getClientRects().length > 0 &&
        getComputedStyle(element).visibility === "visible",
    );
    target?.focus({ preventScroll: true });
  }, [loading, returnSelector]);

  return loadingBackRef;
}
