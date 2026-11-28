import type { ComponentType, ReactNode } from "react";

export type AdminRoute = {
  id: string;
  loadPage: () => Promise<{ default: ComponentType }>;
  /** Page title displayed in the admin header. */
  title?: string;
  /** Local menu to highlight on a route that has no menu of its own. */
  activeMenuId?: string;
} & ({ index: true; path?: never } | { index?: false; path: string });

export interface AdminMenuItem {
  id: string;
  routeId: string;
  label: string;
  groupId: string;
  groupLabel?: string;
  /** Decorative icon supplied by the module. */
  icon?: ReactNode;
}

export interface AdminModule {
  id: string;
  label: string;
  routes: readonly AdminRoute[];
  menu: readonly AdminMenuItem[];
}
