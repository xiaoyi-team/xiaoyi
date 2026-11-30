import { useLayoutEffect } from "react";
import { useLocation } from "react-router";
import { useAdminScrollContext } from "./AdminScrollContext";

/** Reset only explicitly registered non-list pages on each history entry. */
export function useAdminPageTop() {
  const { container } = useAdminScrollContext();
  const { key } = useLocation();
  useLayoutEffect(() => {
    container?.scrollTo({ top: 0, behavior: "instant" });
  }, [container, key]);
}
