import { apiRequest } from "../../../../api/client";
import { isActivityDetail } from "./activityDetailService";
import type { ActivityDetail } from "./activityDetail.dto";

export async function getPublicNotice(signal: AbortSignal): Promise<ActivityDetail | null> {
  const result = await apiRequest<unknown>("/api/front/global_notice", { baseUrl: "", auth: false, cache: "no-store", signal });
  if (result !== null && !isActivityDetail(result)) throw new Error("前台公告返回的数据格式不正确。");
  return result;
}

export async function setActiveNotice(id: number, signal: AbortSignal, isCurrent: () => boolean) {
  return apiRequest<unknown>("/api/cms/global_notice/set_active", {
    method: "POST", baseUrl: "", signal, isAuthSessionCurrent: isCurrent,
    headers: { "Content-Type": "application/json" }, body: JSON.stringify({ record_id: id }),
  });
}
