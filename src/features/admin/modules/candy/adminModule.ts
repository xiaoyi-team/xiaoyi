import type { AdminModule } from "../../moduleContract";

export const candyModule = {
  id: "candy",
  label: "糖果屋",
  routes: [
    {
      id: "import",
      path: "import",
      title: "糖果屋 · 批量导入",
      loadPage: () => import("./pages/ImportPage"),
    },
    {
      id: "overview",
      index: true,
      title: "糖果屋 · 概览",
      loadPage: () => import("./pages/Workspace"),
    },
    {
      id: "goods",
      path: "goods",
      title: "糖果屋 · 官谷图鉴",
      loadPage: () => import("./pages/Workspace"),
    },
    {
      id: "new",
      path: "goods/new",
      title: "糖果屋 · 新增谷子",
      loadPage: () => import("./pages/Workspace"),
    },
    {
      id: "categories",
      path: "categories",
      title: "糖果屋 · 分类与系列",
      loadPage: () => import("./pages/Workspace"),
    },
    {
      id: "images",
      path: "images",
      title: "糖果屋 · 封面管理",
      loadPage: () => import("./pages/Workspace"),
    },
    {
      id: "edit",
      path: "goods/:id",
      title: "编辑糖果屋内容",
      activeMenuId: "goods",
      loadPage: () => import("./pages/Workspace"),
    },
  ],
  menu: [
    {
      id: "import",
      routeId: "import",
      label: "批量导入与模板",
      groupId: "candy",
      groupLabel: "糖果屋",
    },
    {
      id: "overview",
      routeId: "overview",
      label: "概览",
      groupId: "candy",
      groupLabel: "糖果屋",
    },
    {
      id: "goods",
      routeId: "goods",
      label: "官谷图鉴",
      groupId: "candy",
      groupLabel: "糖果屋",
    },
    {
      id: "new",
      routeId: "new",
      label: "新增谷子",
      groupId: "candy",
      groupLabel: "糖果屋",
    },
    {
      id: "categories",
      routeId: "categories",
      label: "分类与系列",
      groupId: "candy",
      groupLabel: "糖果屋",
    },
    {
      id: "images",
      routeId: "images",
      label: "封面管理",
      groupId: "candy",
      groupLabel: "糖果屋",
    },
  ],
} satisfies AdminModule;
