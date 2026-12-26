import { apiRequest } from "../../../../api/client";

export type UserStatsSortBy = "register_time" | "sign_day";

export interface AdminUserStatItem {
  user_id: number;
  uid: string;
  register_time: string | null;
  sign_day: number;
  badge_count: number;
  collect_count: number;
}

export interface AdminUserStatPageOut {
  list: AdminUserStatItem[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface UserStatsQuery {
  page: number;
  page_size: number;
  sortBy: UserStatsSortBy;
}

export async function listUserStats(
  params: UserStatsQuery,
  signal: AbortSignal,
  isAuthSessionCurrent: () => boolean,
): Promise<AdminUserStatPageOut> {
  const query = new URLSearchParams({
    page: String(params.page),
    page_size: String(params.page_size),
    sortBy: params.sortBy,
  });
  const result = await apiRequest<AdminUserStatPageOut>(`/api/cms/admin/user_stat_list?${query}`, {
    baseUrl: "",
    method: "GET",
    responseType: "json",
    signal,
    isAuthSessionCurrent,
  });

  if (
    !result ||
    !Array.isArray(result.list) ||
    !Number.isInteger(result.total) ||
    !Number.isInteger(result.page) ||
    !Number.isInteger(result.page_size) ||
    !Number.isInteger(result.pages)
  ) {
    throw new Error("用户统计列表响应格式不正确。");
  }

  return result;
}
