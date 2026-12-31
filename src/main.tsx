import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode, useSyncExternalStore } from "react";
import router from "./router";
import { createRoot } from "react-dom/client";

import App from "./App";
import { AuthProvider } from "./auth/AuthContext";
import { queryClient } from "./lib/query-client";

import "./index.css";

const root = document.getElementById("root");

if (!root) {
  throw new Error("没有找到 #root 节点");
}

// Keep the standalone baseline free of profile requests even with a saved login.
export function RouteProviders() {
  const diagnostics = useSyncExternalStore(router.subscribe, () =>
    router.state.matches.some(({ route }) => route.id === "draw-animation-diagnostics"),
  );
  return diagnostics ? <App /> : <AuthProvider><App /></AuthProvider>;
}

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouteProviders />
    </QueryClientProvider>
  </StrictMode>,
);
