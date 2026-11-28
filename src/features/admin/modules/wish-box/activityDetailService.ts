import { apiRequest, type ApiRequestOptions } from "../../../../api/client";
import type { ActivityDetail } from "./activityDetail.dto";

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function nullableString(value: unknown): boolean {
  return value === null || typeof value === "string";
}

function dateTime(value: unknown): boolean {
  return typeof value === "string"
    && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})?$/.test(value)
    && Number.isFinite(Date.parse(value));
}

function photo(value: unknown): boolean {
  if (!object(value)) return false;
  const position = (v: unknown) => v === undefined || (typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 100);
  return typeof value.img_key === "string" && typeof value.img_url === "string"
    && typeof value.thumbnail_url === "string" && position(value.pos_x) && position(value.pos_y);
}

function block(value: unknown): boolean {
  return object(value) && Number.isInteger(value.id) && Number.isInteger(value.record_id)
    && Number.isInteger(value.sort) && nullableString(value.title) && nullableString(value.content)
    && (value.font_size === undefined || nullableString(value.font_size))
    && (value.font_color === undefined || nullableString(value.font_color))
    && (value.font_weight === undefined || nullableString(value.font_weight));
}

export function isActivityDetail(value: unknown): value is ActivityDetail {
  return object(value) && Number.isInteger(value.id)
    && typeof value.title === "string" && dateTime(value.start_time)
    && dateTime(value.end_time) && dateTime(value.created_at)
    && dateTime(value.updated_at) && typeof value.act_category === "string"
    && typeof value.act_kind === "string" && nullableString(value.location)
    && nullableString(value.timeline_link) && nullableString(value.content)
    && (value.cover_img === null || photo(value.cover_img))
    && Array.isArray(value.content_photo_list) && value.content_photo_list.every(photo)
    && Array.isArray(value.timeline_photo_list) && value.timeline_photo_list.every(photo)
    && typeof value.timeline_enable === "boolean" && typeof value.notice_enable === "boolean"
    && typeof value.notice_is_show === "boolean"
    && (value.notice_layout_config === null || object(value.notice_layout_config))
    && Array.isArray(value.block_list) && value.block_list.every(block);
}

export async function getActivityDetail(
  recordId: string,
  signal: AbortSignal,
  options?: Pick<ApiRequestOptions, "auth" | "cache" | "isAuthSessionCurrent">,
): Promise<ActivityDetail> {
  const result = await apiRequest<unknown>(`/api/support_record/${encodeURIComponent(recordId)}`, {
    method: "GET", baseUrl: "", auth: false, signal, ...options,
  });
  if (!isActivityDetail(result)) throw new Error("服务器返回的活动详情格式不正确。");
  return result;
}
