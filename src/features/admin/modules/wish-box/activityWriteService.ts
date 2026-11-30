import { ApiError, apiRequest } from "../../../../api/client";
import { isActivityDetail } from "./activityDetailService";
import type { ActivityCreate, ActivityUpdate } from "./activityForm";

export function isUncertainWrite(error: unknown) {
  return !(error instanceof ApiError) || error.status === 0 || error.status >= 500;
}

export async function writeActivity(
  input: { recordId: string; body: ActivityUpdate } | { body: ActivityCreate },
  isCurrent: () => boolean,
  signal: AbortSignal,
) {
  signal.throwIfAborted();
  if (!isCurrent()) throw new Error("当前会话已失效。");
  const editing = "recordId" in input;
  if (!editing) {
    const { cover_img, timeline_enable, timeline_photo_list } = input.body;
    if (!cover_img?.img_key?.trim() || !cover_img.img_url?.trim() || !cover_img.thumbnail_url?.trim()) {
      throw new ApiError("请先上传活动封面。", 400);
    }
    if (timeline_enable && (timeline_photo_list.length < 1 || timeline_photo_list.length > 6)) {
      throw new ApiError("开启时光轴需要 1～6 张图片。", 400);
    }
  }
  const path = editing ? encodeURIComponent(input.recordId) : "add";
  const result = await apiRequest<unknown>(`/api/cms/support_record/${path}`, {
    method: editing ? "PUT" : "POST",
    baseUrl: "",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input.body),
    signal,
    isAuthSessionCurrent: () => !signal.aborted && isCurrent(),
  });
  if (!isActivityDetail(result) || result.id <= 0 || (editing && result.id !== Number(input.recordId))) {
    throw new Error("服务器响应无法确认保存结果。");
  }
  return result;
}
