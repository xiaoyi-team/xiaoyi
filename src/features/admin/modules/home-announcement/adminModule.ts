import { NotificationOutlined } from "@ant-design/icons";
import { createElement } from "react";
import type { AdminModule } from "../../moduleContract";

export const homeAnnouncementModule = {
  id: "home-announcement",
  label: "首页公告",
  routes: [
    { id: "overview", index: true, title: "首页公告", loadPage: () => import("./pages/AnnouncementHomePage") },
    { id: "edit", path: ":id/edit", title: "编辑公告", activeMenuId: "overview", loadPage: () => import("./pages/AnnouncementEditPage") },
    { id: "detail", path: ":id", title: "公告详情", activeMenuId: "overview", loadPage: () => import("./pages/AnnouncementDetailPage") },
    { id: "create", path: "new", title: "新建公告", activeMenuId: "overview", loadPage: () => import("./pages/AnnouncementCreatePage") },
  ],
  menu: [{ id: "overview", routeId: "overview", label: "首页公告", groupId: "home-announcement", groupLabel: "首页", icon: createElement(NotificationOutlined) }],
} satisfies AdminModule;
