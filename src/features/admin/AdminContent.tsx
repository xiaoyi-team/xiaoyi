import { useMemo, useState, type ReactNode } from "react";
import { AdminScrollContext } from "./scroll/AdminScrollContext";

export function AdminContent({ children }: { children: ReactNode }) {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  const [positions] = useState(() => new Map<string, number>());
  const value = useMemo(() => ({ container, positions }), [container, positions]);
  return (
    <main ref={setContainer} className="min-h-0 min-w-0 flex-1 overflow-y-auto px-5 py-8 sm:px-8 sm:py-10">
      <AdminScrollContext.Provider value={value}><div className="mx-auto w-full max-w-6xl">{children}</div></AdminScrollContext.Provider>
    </main>
  );
}
