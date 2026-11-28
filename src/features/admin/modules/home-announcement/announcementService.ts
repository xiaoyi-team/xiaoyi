import { apiRequest } from "../../../../api/client";
import type { CreateAnnouncementRequest, CreateAnnouncementResponse } from "./announcementTypes";

export function createAnnouncement(body: CreateAnnouncementRequest, isCurrent: () => boolean) {
  return apiRequest<CreateAnnouncementResponse>("/api/v1/announcements/upload", {
    method: "POST",
    baseUrl: "",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    isAuthSessionCurrent: isCurrent,
    responseType: "json",
  });
}
