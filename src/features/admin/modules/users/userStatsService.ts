import { apiRequest } from "../../../../api/client";
import { CancelledError } from "@tanstack/react-query";

export type UserStatsSortBy = "register_time" | "sign_day";

export interface AdminUserStatItem {
  user_id: number;
  uid: string;
  nickname?: string | null;
  nickname_remain?: number;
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
  keyword?: string;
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
  if (params.keyword?.trim()) query.set("keyword", params.keyword.trim());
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

export interface AdminNicknameChange {
  user_id: number;
  uid: string;
  new_nickname: string;
  reason?: string;
}

export function validateAdminNickname(value: string): string {
  if (!value.trim()) throw new Error("昵称不能为空或仅包含空格");
  if (Array.from(value).length > 16) throw new Error("昵称不能超过16个字符");
  // The Chinese numeral 〇 (U+3007) is not a Unified_Ideograph.
  if (/[^\p{Unified_Ideograph}\u3007A-Za-z0-9]/u.test(value)) {
    throw new Error("昵称仅支持中文、英文字母和数字，不支持空格、特殊符号或Emoji");
  }
  return value;
}

export async function changeAdminNickname(
  input: AdminNicknameChange,
  signal: AbortSignal,
  isAuthSessionCurrent: () => boolean,
): Promise<void> {
  const nickname = validateAdminNickname(input.new_nickname);
  if (!Number.isSafeInteger(input.user_id) || input.user_id < 1 || !input.uid.trim()) {
    throw new Error("目标用户信息无效，请刷新列表后重试。");
  }
  const result = await apiRequest<unknown>("/api/cms/admin/nickname/change", {
    baseUrl: "", method: "POST", responseType: "json", signal,
    isAuthSessionCurrent,
    beforeFetch: () => {
      if (signal.aborted || !isAuthSessionCurrent()) throw new CancelledError();
    },
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ user_id: input.user_id, uid: input.uid,
      new_nickname: nickname, ...(input.reason?.trim() ? { reason: input.reason.trim() } : {}) }),
  });
  if (result && typeof result === "object" && (
    ("success" in result && result.success === false)
    || ("code" in result && typeof result.code === "number" && result.code >= 400)
  )) {
    throw new Error("msg" in result && typeof result.msg === "string"
      ? result.msg : "管理员改名未成功，请刷新列表核对后重试。");
  }
}
