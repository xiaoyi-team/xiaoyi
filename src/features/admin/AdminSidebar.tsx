import { useEffect, useState } from "react";
import { ConfigProvider, Menu } from "antd";
import { GiftOutlined, HomeOutlined } from "@ant-design/icons";
import { Link, matchPath, useLocation, useNavigate } from "react-router";
import brandLogo from "../../assets/admin/title-shadow.svg";
import type { AdminMenuGroups } from "./assembleModules";

interface AdminSidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  menuGroups: AdminMenuGroups;
  activeMenuId?: string;
  drawer?: boolean;
  onNavigate?: () => void;
}

export function AdminSidebar({ collapsed, onToggle, menuGroups, activeMenuId, drawer = false, onNavigate }: AdminSidebarProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [desktop, setDesktop] = useState(() => window.matchMedia("(min-width: 768px)").matches);
  useEffect(() => {
    const media = window.matchMedia("(min-width: 768px)");
    const update = () => setDesktop(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const isHome = matchPath({ path: "/admin", end: true }, pathname) !== null;
  const items = [
    { key: "home", icon: <HomeOutlined />, label: <Link to="/admin" aria-current={isHome ? "page" : undefined}>后台首页</Link>, title: "后台首页" },
    ...menuGroups.flatMap(group => group.links.map(link => ({
      key: link.id,
      icon: <GiftOutlined />,
      label: <Link to={link.to} aria-current={activeMenuId === link.id ? "page" : undefined}>{group.id === "wish-box" ? group.label : link.label}</Link>,
      title: group.id === "wish-box" ? group.label : link.label,
    }))),
  ];
  return (
    <aside className={`shrink-0 border-[#dce3ed] bg-white ${drawer ? "flex h-full w-full flex-col" : `hidden md:flex md:h-full md:flex-col md:border-r ${collapsed ? "md:w-20" : "md:w-60"}`}`}>
      <div className={`flex min-h-16 items-center justify-between gap-3 px-4 md:min-h-20 ${collapsed ? "md:flex-col md:justify-start md:gap-2 md:pt-4" : ""}`}>
        <div className="flex min-w-0 items-center gap-3">
          <span aria-label="Xiaoyi 管理后台" className={`hidden size-10 shrink-0 place-items-center rounded-xl bg-[#344f7d] text-lg font-semibold text-white ${collapsed ? "md:grid" : ""}`}>XY</span>
          <img src={brandLogo} alt="Xiaoyi 管理后台" className={`h-14 w-auto max-w-full object-contain ${collapsed ? "md:hidden" : ""}`} />
        </div>
        <button type="button" onClick={onToggle} aria-label={collapsed ? "展开侧边栏" : "收起侧边栏"} aria-expanded={!collapsed} aria-controls="admin-sidebar-navigation" className="hidden size-11 shrink-0 items-center justify-center rounded-lg text-[#536781] hover:bg-[#edf2f8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4168a1] md:flex">
          <span aria-hidden="true" className="text-3xl leading-none">{collapsed ? "›" : "‹"}</span>
        </button>
      </div>
      <nav id={drawer ? "admin-drawer-navigation" : "admin-sidebar-navigation"} aria-label="后台导航" className="min-h-0 flex-1 overflow-y-auto px-3 pb-3 pt-4">
        <ConfigProvider theme={{ components: { Menu: { itemHeight: 44, itemBorderRadius: 8, itemMarginInline: 0, itemColor: "#536781", itemSelectedBg: "#EAF0FA", itemSelectedColor: "#365783", itemHoverBg: "#edf2f8", collapsedWidth: 55 } } }}>
          <Menu mode="inline" inlineCollapsed={!drawer && desktop && collapsed} selectedKeys={isHome ? ["home"] : activeMenuId ? [activeMenuId] : []} items={items} onClick={({ key, domEvent }) => { onNavigate?.(); if ((domEvent.target as Element).closest("a")) return; const target = key === "home" ? "/admin" : menuGroups.flatMap(group => group.links).find(link => link.id === key)?.to; if (target) void navigate(target); }} className="!border-0" />
        </ConfigProvider>
      </nav>
    </aside>
  );
}
