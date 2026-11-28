import { createElement } from "react";
import { GiftOutlined } from "@ant-design/icons";
import type { AdminModule } from "../../moduleContract";

export const wishBoxModule = {
  id: "wish-box",
  label: "心愿盒",
  routes: [
    { id: "activities", index: true, title: "活动管理", loadPage: () => import("./pages/ActivityListPage") },
    { id: "activity-new", title: "新增活动", path: "activities/new", activeMenuId: "activities", loadPage: () => import("./pages/ActivityFormPage") },
    { id: "activity-edit", title: "编辑活动", path: "activities/:recordId/edit", activeMenuId: "activities", loadPage: () => import("./pages/ActivityFormPage") },
    { id: "activity-detail", title: "活动详情", path: "activities/:recordId", activeMenuId: "activities", loadPage: () => import("./pages/ActivityDetailPage") },
  ],
  menu: [
    { id: "activities", routeId: "activities", label: "历史活动", groupId: "wish-box", groupLabel: "心愿盒", icon: createElement(GiftOutlined) },
  ],
} satisfies AdminModule;
