import { apiRequest } from "../../../../api/client";
import type { AnnouncementListResponse, CreateAnnouncementRequest, CreateAnnouncementResponse, UpdateAnnouncementRequest, UpdateAnnouncementResponse, UpdateAnnouncementStatusRequest } from "./announcementTypes";

export const announcementListKey = (adminId: number) => ["admin", "home-announcement", "list", adminId] as const;

export function getAnnouncements(isCurrent: () => boolean, signal?: AbortSignal) {
  return apiRequest<AnnouncementListResponse>("/api/v1/announcements/admin", {
    method: "GET", baseUrl: "", responseType: "json", isAuthSessionCurrent: isCurrent, signal,
  });
}

export function createAnnouncement(body: CreateAnnouncementRequest, isCurrent: () => boolean, beforeFetch: () => undefined) {
  return apiRequest<CreateAnnouncementResponse>("/api/v1/announcements/upload", {
    method: "POST",
    baseUrl: "",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    isAuthSessionCurrent: isCurrent,
    beforeFetch,
    responseType: "json",
  });
}

export async function updateAnnouncement(id: number, body: UpdateAnnouncementRequest, isCurrent: () => boolean): Promise<UpdateAnnouncementResponse> {
  const result = await apiRequest<unknown>(`/api/v1/announcements/${id}`, {
    method: "PATCH", baseUrl: "", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body), isAuthSessionCurrent: isCurrent, responseType: "json",
    beforeFetch: () => { if (!isCurrent()) throw new Error("管理员身份已失效，请重新登录。"); return undefined; },
  });
  return validateUpdateResponse(result, id);
}

function validateUpdateResponse(result: unknown, id: number): UpdateAnnouncementResponse {
  const value = result as Partial<UpdateAnnouncementResponse> | null;
  const item = value?.announcement;
  if (value?.success !== true || typeof value.updated !== "boolean" || !item ||
      !Number.isSafeInteger(item.id) || item.id !== id || !Number.isSafeInteger(item.version) || item.version < 1 ||
      typeof item.title !== "string" || typeof item.content !== "string" || typeof item.is_popup !== "boolean" ||
      typeof item.status !== "boolean" || typeof item.effective_date !== "string" ||
      typeof item.created_at !== "string" || typeof item.updated_at !== "string" ||
      typeof item.effective_start_at !== "string" || !(typeof item.effective_end_at === "string" || item.effective_end_at === null)) {
    throw new Error("保存响应格式不正确，请返回详情刷新后核实结果。");
  }
  return value as UpdateAnnouncementResponse;
}

export async function updateAnnouncementStatus(id: number, body: UpdateAnnouncementStatusRequest, isCurrent: () => boolean): Promise<UpdateAnnouncementResponse> {
  const result = await apiRequest<unknown>(`/api/v1/announcements/${id}`, {
    method: "PATCH", baseUrl: "", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: body.status }), isAuthSessionCurrent: isCurrent, responseType: "json",
    beforeFetch: () => { if (!isCurrent()) throw new Error("管理员身份已失效，请重新登录。"); return undefined; },
  });
  return validateUpdateResponse(result, id);
}
