import { createContext, useContext, useLayoutEffect } from "react";

export const RouteSceneLoadingContext = createContext<((pending: boolean) => void) | null>(null);

export function useRouteSceneLoading(pending: boolean) {
  const setPending = useContext(RouteSceneLoadingContext);
  useLayoutEffect(() => {
    setPending?.(pending);
  }, [pending, setPending]);
}
