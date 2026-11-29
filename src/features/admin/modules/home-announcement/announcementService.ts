import { apiRequest } from "../../../../api/client";
import type { AnnouncementListResponse, CreateAnnouncementRequest, CreateAnnouncementResponse } from "./announcementTypes";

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
