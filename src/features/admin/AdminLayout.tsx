import { useState, type ReactNode } from "react";
import { Drawer } from "antd";
import { Toaster } from "sonner";
import { AdminSidebar } from "./AdminSidebar";
import { AdminHeader } from "./AdminHeader";
import { AdminContent } from "./AdminContent";
import type { AdminMenuGroups } from "./assembleModules";

interface AdminLayoutProps {
  children: ReactNode;
  onLogout: () => void;
  menuGroups: AdminMenuGroups;
  activeMenuId?: string;
  pageTitle: string;
}

export function AdminLayout({ children, onLogout, menuGroups, activeMenuId, pageTitle }: AdminLayoutProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div data-admin-layout className="font-sans flex h-dvh min-h-0 flex-col bg-[#f4f6fa] text-[#263652] md:flex-row">
      <Toaster position="bottom-right" richColors closeButton />
      <AdminSidebar
        collapsed={collapsed}
        onToggle={() => setCollapsed((value) => !value)}
        menuGroups={menuGroups}
        activeMenuId={activeMenuId}
      />
      <Drawer title={null} placement="left" size={240} open={drawerOpen} onClose={() => setDrawerOpen(false)} closable={false} destroyOnHidden rootClassName="md:hidden" styles={{ body: { padding: 0 } }}>
        <AdminSidebar drawer collapsed={false} onToggle={() => {}} menuGroups={menuGroups} activeMenuId={activeMenuId} onNavigate={() => setDrawerOpen(false)} />
      </Drawer>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <AdminHeader onLogout={onLogout} title={pageTitle} onOpenMenu={() => setDrawerOpen(true)} />
        <AdminContent>{children}</AdminContent>
      </div>
    </div>
  );
}
