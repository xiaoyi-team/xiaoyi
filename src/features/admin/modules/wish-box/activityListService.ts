import { apiRequest } from "../../../../api/client";
import type { ActivityListFilters, PhotoItem, SupportRecordListOut } from "./activityList.dto";

interface ListActivitiesOptions {
  signal: AbortSignal;
  isAuthSessionCurrent: () => boolean;
}

export function normalizeActivityListFilters(filters: ActivityListFilters): ActivityListFilters {
  const year = filters.year?.trim();
  const { act_category, act_kind, act_status } = filters;

  return {
    ...(year ? { year } : {}),
    ...(act_category ? { act_category } : {}),
    ...(act_kind ? { act_kind } : {}),
    ...(act_status ? { act_status } : {}),
  };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isDateTime(value: unknown): value is string {
  return typeof value === "string"
    && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})?$/.test(value)
    && Number.isFinite(Date.parse(value));
}

function isPhotoPosition(value: unknown): boolean {
  return value === undefined
    || (typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 100);
}

function isPhotoItem(value: unknown): value is PhotoItem {
  return isObject(value)
    && typeof value.img_key === "string"
    && typeof value.img_url === "string"
    && typeof value.thumbnail_url === "string"
    && isPhotoPosition(value.pos_x)
    && isPhotoPosition(value.pos_y);
}

function isActivity(value: unknown): value is SupportRecordListOut {
  return isObject(value)
    && Number.isInteger(value.id)
    && typeof value.title === "string"
    && isDateTime(value.start_time)
    && isDateTime(value.end_time)
    && typeof value.act_category === "string"
    && typeof value.act_kind === "string"
    && (value.location === null || typeof value.location === "string")
    && (value.cover_img === null || isPhotoItem(value.cover_img))
    && Array.isArray(value.content_photo_list) && value.content_photo_list.every(isPhotoItem)
    && typeof value.timeline_enable === "boolean"
    && Array.isArray(value.timeline_photo_list) && value.timeline_photo_list.every(isPhotoItem)
    && (value.timeline_link === null || typeof value.timeline_link === "string")
    && typeof value.notice_enable === "boolean"
    && typeof value.notice_is_show === "boolean"
    && (value.notice_layout_config === null || isObject(value.notice_layout_config))
    && isDateTime(value.created_at)
    && isDateTime(value.updated_at);
}

export async function listActivities(
  filters: ActivityListFilters,
  { signal, isAuthSessionCurrent }: ListActivitiesOptions,
): Promise<SupportRecordListOut[]> {
  const query = new URLSearchParams(Object.entries(normalizeActivityListFilters(filters))).toString();
  const path = "/api/support_record/aggregate/list";
  const response = await apiRequest<unknown>(query ? `${path}?${query}` : path, {
    method: "GET",
    baseUrl: "",
    signal,
    isAuthSessionCurrent,
  });

  if (!Array.isArray(response) || !response.every(isActivity)) {
    throw new Error("服务器返回的历史活动列表格式不正确。");
  }

  return response;
}
