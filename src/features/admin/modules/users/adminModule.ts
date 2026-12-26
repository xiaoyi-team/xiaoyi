import type { AdminModule } from "../../moduleContract";

export const usersModule = {
  id: "users",
  label: "用户管理",
  routes: [
    { id: "stats", index: true, title: "用户统计", loadPage: () => import("./pages/UserStatsPage") },
  ],
  menu: [
    { id: "stats", routeId: "stats", label: "用户统计", groupId: "users", groupLabel: "用户管理" },
  ],
} satisfies AdminModule;
