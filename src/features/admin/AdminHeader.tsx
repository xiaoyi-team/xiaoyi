import { MenuOutlined } from "@ant-design/icons";
import { Link } from "react-router";

export function AdminHeader({ onLogout, title, onOpenMenu }: { onLogout: () => void; title: string; onOpenMenu: () => void }) {
  return (
    <header className="flex min-h-16 shrink-0 items-center justify-between gap-3 border-b border-[#dce3ed] bg-white px-5 sm:px-8 md:min-h-20">
      <div className="flex min-w-0 items-center gap-2">
        <button type="button" aria-label="打开导航菜单" aria-controls="admin-drawer-navigation" onClick={onOpenMenu} className="inline-flex size-11 items-center justify-center rounded-lg text-[#536781] hover:bg-[#edf2f8] focus-visible:outline-2 focus-visible:outline-offset-2 md:hidden"><MenuOutlined /></button>
        <span className="text-sm font-medium text-[#536781]">{title}</span>
      </div>
      <div className="flex shrink-0 items-center gap-1 sm:gap-3">
        <Link to="/home" className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-[#31578d] hover:bg-[#edf2f8] focus-visible:outline-2 focus-visible:outline-offset-2">
          返回首页
        </Link>
        <button type="button" onClick={onLogout} className="min-h-11 shrink-0 rounded-lg px-3 text-sm font-medium text-[#31578d] hover:bg-[#edf2f8] focus-visible:outline-2 focus-visible:outline-offset-2">
          退出登录
        </button>
      </div>
    </header>
  );
}
