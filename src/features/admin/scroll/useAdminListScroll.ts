import { useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router";
import { useAdminScrollContext } from "./AdminScrollContext";

/** A list entry owns its position; REPLACE may supply a stable entry identity. */
export function useAdminListScroll(ready: boolean, entryKey?: string) {
  const { container, positions } = useAdminScrollContext();
  const location = useLocation();
  const navigation = useNavigationType();
  const key = entryKey ?? location.key;
  const pending = useRef<{ key: string; top: number } | null>(null);

  useLayoutEffect(() => {
    if (!container) return;
    pending.current = { key, top: navigation === "POP" ? positions.get(key) ?? 0 : 0 };
    container.scrollTo({ top: 0, behavior: "instant" });
    const save = () => {
      if (!pending.current) positions.set(key, container.scrollTop);
    };
    container.addEventListener("scroll", save, { passive: true });
    container.addEventListener("click", save, true);
    return () => {
      container.removeEventListener("scroll", save);
      container.removeEventListener("click", save, true);
      pending.current = null;
    };
    // Navigation type is captured when this list entry is activated, not on its REPLACE updates.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [container, key, positions]);

  useLayoutEffect(() => {
    if (!container || !ready || pending.current?.key !== key) return;
    const top = pending.current.top;
    pending.current = null;
    container.scrollTo({ top, behavior: "instant" });
    positions.set(key, container.scrollTop);
  }, [container, key, positions, ready]);
}
