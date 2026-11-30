import { createContext, useContext } from "react";

export type ScrollContextValue = { positions: Map<string, number>; container: HTMLElement | null };
export const AdminScrollContext = createContext<ScrollContextValue | null>(null);
export function useAdminScrollContext() {
  const value = useContext(AdminScrollContext);
  if (!value) throw new Error("Admin scroll provider is missing");
  return value;
}
