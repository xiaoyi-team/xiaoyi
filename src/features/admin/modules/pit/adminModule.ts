import type { AdminModule } from "../../moduleContract";

export const pitModule = {
  id: "pit",
  label: "加油站",
  routes: [
    {
      id: "overview",
      index: true,
      title: "加油站 · 概览",
      loadPage: () => import("./pages/Workspace"),
    },
    {
      id: "records",
      path: "records",
      title: "加油站 · 维权记录",
      loadPage: () => import("./pages/Workspace"),
    },
    {
      id: "new",
      path: "records/new",
      title: "加油站 · 新增记录",
      loadPage: () => import("./pages/Workspace"),
    },
    {
      id: "categories",
      path: "categories",
      title: "加油站 · 分类目录",
      loadPage: () => import("./pages/Workspace"),
    },
    {
      id: "status",
      path: "status",
      title: "加油站 · 处理状态",
      loadPage: () => import("./pages/Workspace"),
    },
    {
      id: "images",
      path: "images",
      title: "加油站 · 证据图片",
      loadPage: () => import("./pages/Workspace"),
    },
    {
      id: "edit",
      path: "records/:id",
      title: "编辑加油站内容",
      activeMenuId: "records",
      loadPage: () => import("./pages/Workspace"),
    },
  ],
  menu: [
    {
      id: "overview",
      routeId: "overview",
      label: "概览",
      groupId: "pit",
      groupLabel: "加油站",
    },
    {
      id: "records",
      routeId: "records",
      label: "维权记录",
      groupId: "pit",
      groupLabel: "加油站",
    },
    {
      id: "new",
      routeId: "new",
      label: "新增记录",
      groupId: "pit",
      groupLabel: "加油站",
    },
    {
      id: "categories",
      routeId: "categories",
      label: "分类目录",
      groupId: "pit",
      groupLabel: "加油站",
    },
    {
      id: "status",
      routeId: "status",
      label: "处理状态",
      groupId: "pit",
      groupLabel: "加油站",
    },
    {
      id: "images",
      routeId: "images",
      label: "证据图片",
      groupId: "pit",
      groupLabel: "加油站",
    },
  ],
} satisfies AdminModule;
