import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { DownOutlined, GiftOutlined, NotificationOutlined, ShoppingOutlined, TeamOutlined, ToolOutlined, TrophyOutlined } from "@ant-design/icons";
import { createPortal } from "react-dom";
import { Link, matchPath, useLocation } from "react-router";
import brandLogo from "../../assets/admin/title-shadow.svg";
import type { AdminMenuGroups } from "./assembleModules";
import styles from "./AdminSidebar.module.css";

const groupIcons = {
  "wish-box": GiftOutlined,
  "home-announcement": NotificationOutlined,
  candy: ShoppingOutlined,
  pit: ToolOutlined,
  "school-vote": TrophyOutlined,
  users: TeamOutlined,
};

interface AdminSidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  menuGroups: AdminMenuGroups;
  activeMenuId?: string;
  drawer?: boolean;
  onNavigate?: () => void;
}

export function AdminSidebar({
  collapsed,
  onToggle,
  menuGroups,
  activeMenuId,
  drawer = false,
  onNavigate,
}: AdminSidebarProps) {
  const { pathname } = useLocation();
  const instanceId = useId();
  const activeGroupId = menuGroups.find((group) => group.links.some((link) => link.id === activeMenuId))?.id;
  const renderInlineMenus = drawer || !collapsed;
  const [previousPath, setPreviousPath] = useState(pathname);
  const [previousInlineMenuState, setPreviousInlineMenuState] = useState(renderInlineMenus);
  const [expandedGroups, setExpandedGroups] = useState<string[]>(() =>
    renderInlineMenus && activeGroupId ? [activeGroupId] : [],
  );
  const [flyoutGroupId, setFlyoutGroupId] = useState<string | null>(null);
  const [flyoutPosition, setFlyoutPosition] = useState({ top: 8, left: 8 });
  const [desktopViewport, setDesktopViewport] = useState(() =>
    typeof window !== "undefined" && window.matchMedia("(min-width: 48rem)").matches,
  );
  const flyoutRef = useRef<HTMLDivElement>(null);
  const flyoutTriggerRef = useRef<HTMLButtonElement>(null);
  if (previousPath !== pathname || previousInlineMenuState !== renderInlineMenus) {
    setPreviousPath(pathname);
    setPreviousInlineMenuState(renderInlineMenus);
    setFlyoutGroupId(null);
    if (renderInlineMenus && activeGroupId) {
      setExpandedGroups((groups) => groups.includes(activeGroupId) ? groups : [...groups, activeGroupId]);
    }
  }
  const isFlyoutMode = collapsed && !drawer && desktopViewport;
  const flyoutGroup = isFlyoutMode
    ? menuGroups.find((group) => group.id === flyoutGroupId)
    : undefined;
  const isCurrentPage = (path: string) =>
    matchPath({ path, end: true }, pathname) !== null;
  const isHome = isCurrentPage("/admin");
  const labelClass = collapsed ? "md:sr-only" : "";
  function linkClass(active: boolean, compact = collapsed) {
    return `flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#4168a1] ${active ? "bg-[#eaf0f9] text-[#31578d]" : "text-[#536781] hover:bg-[#edf2f8]"} ${compact ? "md:justify-center" : ""}`;
  }

  useEffect(() => {
    const desktopMedia = window.matchMedia("(min-width: 48rem)");
    const updateDesktopViewport = (event: MediaQueryListEvent) => {
      if (!event.matches) {
        setFlyoutGroupId(null);
        flyoutTriggerRef.current = null;
      }
      setDesktopViewport(event.matches);
    };

    desktopMedia.addEventListener("change", updateDesktopViewport);
    return () => desktopMedia.removeEventListener("change", updateDesktopViewport);
  }, []);

  useEffect(() => {
    if (isFlyoutMode && flyoutGroupId) {
      const closeOnOutsidePointer = (event: PointerEvent) => {
        const target = event.target;
        if (!(target instanceof Node)) return;
        if (flyoutRef.current?.contains(target) || flyoutTriggerRef.current?.contains(target)) return;
        setFlyoutGroupId(null);
        flyoutTriggerRef.current = null;
      };
      const closeOnEscape = (event: KeyboardEvent) => {
        if (event.key !== "Escape") return;
        setFlyoutGroupId(null);
        flyoutTriggerRef.current?.focus();
        flyoutTriggerRef.current = null;
      };

      document.addEventListener("pointerdown", closeOnOutsidePointer, true);
      document.addEventListener("keydown", closeOnEscape);
      return () => {
        document.removeEventListener("pointerdown", closeOnOutsidePointer, true);
        document.removeEventListener("keydown", closeOnEscape);
      };
    }
  }, [isFlyoutMode, flyoutGroupId]);

  useLayoutEffect(() => {
    if (!flyoutGroup || !flyoutRef.current || !flyoutTriggerRef.current) return;

    const updatePosition = () => {
      const trigger = flyoutTriggerRef.current;
      const flyout = flyoutRef.current;
      if (!trigger || !flyout) return;

      const triggerRect = trigger.getBoundingClientRect();
      const flyoutRect = flyout.getBoundingClientRect();
      const sidebarRect = trigger.closest("aside")?.getBoundingClientRect();
      const maxTop = Math.max(8, window.innerHeight - flyoutRect.height - 8);
      const maxLeft = Math.max(8, window.innerWidth - flyoutRect.width - 8);
      setFlyoutPosition({
        top: Math.min(Math.max(triggerRect.top, 8), maxTop),
        left: Math.min((sidebarRect?.right ?? triggerRect.right) + 8, maxLeft),
      });
    };

    updatePosition();
    window.addEventListener("resize", updatePosition);
    document.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      document.removeEventListener("scroll", updatePosition, true);
    };
  }, [flyoutGroup]);

  return (
    <aside
      className={`shrink-0 border-[#dce3ed] bg-white ${drawer ? "flex h-full w-full flex-col" : `hidden md:flex md:h-full md:flex-col md:border-r ${collapsed ? "md:w-20" : "md:w-60"}`}`}
    >
      <div
        className={`flex min-h-16 items-center justify-between gap-3 px-4 md:min-h-20 ${collapsed ? "md:flex-col md:justify-start md:gap-2 md:pt-4" : ""}`}
      >
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-label="Xiaoyi 管理后台"
            className={`hidden size-10 shrink-0 place-items-center rounded-xl bg-[#344f7d] text-lg font-semibold text-white ${collapsed ? "md:grid" : ""}`}
          >
            XY
          </span>
          <img
            src={brandLogo}
            alt="Xiaoyi 管理后台"
            className={`h-14 w-auto max-w-full object-contain ${collapsed ? "md:hidden" : ""}`}
          />
        </div>
        <button
          type="button"
          onClick={() => {
            setFlyoutGroupId(null);
            flyoutTriggerRef.current = null;
            onToggle();
          }}
          aria-label={collapsed ? "展开侧边栏" : "收起侧边栏"}
          aria-expanded={!collapsed}
          aria-controls="admin-sidebar-navigation"
          className={`${drawer ? "hidden" : "hidden md:flex"} size-11 shrink-0 items-center justify-center rounded-lg text-[#536781] hover:bg-[#edf2f8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4168a1]`}
        >
          <span aria-hidden="true" className="text-3xl leading-none">
            {collapsed ? "›" : "‹"}
          </span>
        </button>
      </div>
      <nav
        id={drawer ? "admin-drawer-navigation" : "admin-sidebar-navigation"}
        aria-label="后台导航"
        className={`${styles.navigation} min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-3 pb-3 pt-4`}
      >
        <Link
          to="/admin"
          onClick={() => {
            setFlyoutGroupId(null);
            flyoutTriggerRef.current = null;
            onNavigate?.();
          }}
          aria-current={isHome ? "page" : undefined}
          className={linkClass(isHome)}
        >
          <span aria-hidden="true" className="text-lg">
            ⌂
          </span>
          <span className={labelClass}>后台首页</span>
        </Link>
        {menuGroups.map((group) => {
          const expanded = expandedGroups.includes(group.id);
          const groupId = `${instanceId}-${group.id}`;
          const GroupIcon = groupIcons[group.id as keyof typeof groupIcons];
          const flyoutOpen = flyoutGroupId === group.id && Boolean(flyoutGroup);
          const activeRouteGroup = activeGroupId === group.id;
          const selected = isFlyoutMode && (activeRouteGroup || flyoutOpen);
          return (
          <section
            key={group.id}
            aria-labelledby={`${groupId}-heading`}
            className="mt-4"
          >
            <h2
              id={`${groupId}-heading`}
            >
              <button
                type="button"
                aria-expanded={isFlyoutMode ? flyoutOpen : expanded}
                aria-controls={isFlyoutMode ? (flyoutOpen ? `${groupId}-flyout` : undefined) : `${groupId}-links`}
                title={isFlyoutMode && !flyoutGroup ? group.label : undefined}
                onClick={(event) => {
                  if (isFlyoutMode) {
                    if (flyoutOpen) {
                      setFlyoutGroupId(null);
                      flyoutTriggerRef.current = null;
                    } else {
                      flyoutTriggerRef.current = event.currentTarget;
                      setFlyoutGroupId(group.id);
                    }
                    return;
                  }
                  setExpandedGroups((groups) => expanded ? groups.filter((id) => id !== group.id) : [...groups, group.id]);
                }}
                className={`flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left text-[16px] font-medium hover:bg-[#edf2f8] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#4168a1] ${selected ? "bg-[#eaf0f9] text-[#31578d]" : "text-[#687991]"} ${collapsed ? "md:justify-center" : "md:justify-between"}`}
              >
                {GroupIcon && <GroupIcon aria-hidden="true" className="shrink-0 text-lg text-[#536781]" />}
                <span className={`min-w-0 flex-1 ${labelClass}`}>{group.label}</span>
                {!collapsed && <DownOutlined aria-hidden="true" className={`shrink-0 text-xs ${expanded ? "" : "-rotate-90"}`} />}
              </button>
            </h2>
            {renderInlineMenus && (
              <ul id={`${groupId}-links`} hidden={!expanded} className="space-y-1">
                {group.links.map((link) => (
                  <li key={link.id}>
                    <Link
                      to={link.to}
                      onClick={onNavigate}
                      aria-current={isCurrentPage(link.to) ? "page" : undefined}
                      title={collapsed ? link.label : undefined}
                      className={linkClass(activeMenuId === link.id)}
                    >
                      <span className={`min-w-0 truncate ${labelClass}`}>
                        {link.label}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ); })}
      </nav>
      {flyoutGroup && createPortal(
        <div
          id={`${instanceId}-${flyoutGroup.id}-flyout`}
          ref={flyoutRef}
          aria-labelledby={`${instanceId}-${flyoutGroup.id}-flyout-heading`}
          className="fixed z-[60] hidden w-60 overflow-y-auto rounded-lg border border-[#dce3ed] bg-white p-2 shadow-lg md:block"
          style={{ top: flyoutPosition.top, left: flyoutPosition.left, maxHeight: "calc(100dvh - 16px)" }}
        >
          <h2 id={`${instanceId}-${flyoutGroup.id}-flyout-heading`} className="px-3 py-2 text-sm font-medium text-[#687991]">
            {flyoutGroup.label}
          </h2>
          <nav aria-label={`${flyoutGroup.label}子菜单`}>
            <ul className="space-y-1">
              {flyoutGroup.links.map((link) => (
                <li key={link.id}>
                  <Link
                    to={link.to}
                    onClick={() => {
                      setFlyoutGroupId(null);
                      flyoutTriggerRef.current = null;
                      onNavigate?.();
                    }}
                    aria-current={isCurrentPage(link.to) ? "page" : undefined}
                    className={linkClass(activeMenuId === link.id, false)}
                  >
                    <span className="min-w-0 truncate">{link.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>,
        document.body,
      )}
    </aside>
  );
}
