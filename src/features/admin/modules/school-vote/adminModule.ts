import type { AdminModule } from "../../moduleContract";

export const schoolVoteModule = {
  id: "school-vote",
  label: "海事高中",
  routes: [
    {
      id: "overview",
      index: true,
      title: "海事高中 · 概览",
      loadPage: () => import("./pages/Workspace"),
    },
    {
      id: "votes",
      path: "votes",
      title: "海事高中 · 全部投票",
      loadPage: () => import("./pages/Workspace"),
    },
    {
      id: "new",
      path: "votes/new",
      title: "海事高中 · 创建投票",
      loadPage: () => import("./pages/Workspace"),
    },
    {
      id: "ongoing",
      path: "ongoing",
      title: "海事高中 · 进行中",
      loadPage: () => import("./pages/Workspace"),
    },
    {
      id: "ended",
      path: "ended",
      title: "海事高中 · 已结束",
      loadPage: () => import("./pages/Workspace"),
    },
    {
      id: "results",
      path: "results",
      title: "海事高中 · 结果统计",
      loadPage: () => import("./pages/Workspace"),
    },
    {
      id: "edit",
      path: "votes/:id",
      title: "编辑海事高中内容",
      activeMenuId: "votes",
      loadPage: () => import("./pages/Workspace"),
    },
  ],
  menu: [
    {
      id: "overview",
      routeId: "overview",
      label: "概览",
      groupId: "school-vote",
      groupLabel: "海事高中",
    },
    {
      id: "votes",
      routeId: "votes",
      label: "全部投票",
      groupId: "school-vote",
      groupLabel: "海事高中",
    },
    {
      id: "new",
      routeId: "new",
      label: "创建投票",
      groupId: "school-vote",
      groupLabel: "海事高中",
    },
    {
      id: "ongoing",
      routeId: "ongoing",
      label: "进行中",
      groupId: "school-vote",
      groupLabel: "海事高中",
    },
    {
      id: "ended",
      routeId: "ended",
      label: "已结束",
      groupId: "school-vote",
      groupLabel: "海事高中",
    },
    {
      id: "results",
      routeId: "results",
      label: "结果统计",
      groupId: "school-vote",
      groupLabel: "海事高中",
    },
  ],
} satisfies AdminModule;
