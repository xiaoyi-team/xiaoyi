import type { Announcement } from "./announcementTypes";

export type StatusFilter = "all" | "enabled" | "disabled";
export type EffectiveFilter = "all" | "active" | "not-started" | "expired" | "inactive-in-range";
export type PopupFilter = "all" | "popup" | "not-popup";

export interface AnnouncementFilters {
  status: StatusFilter;
  effective: EffectiveFilter;
  popup: PopupFilter;
  keyword: string;
}

function parseZonedTimestamp(value: unknown): number | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/i.test(value)) return null;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? timestamp : null;
}

function matchesEffectiveFilter(announcement: Announcement, filter: EffectiveFilter, now: number): boolean {
  if (filter === "all") return true;

  const start = parseZonedTimestamp(announcement.effective_start_at);
  const end = announcement.effective_end_at === null ? null : parseZonedTimestamp(announcement.effective_end_at);
  if (start === null || (announcement.effective_end_at !== null && end === null)) return false;

  if (now < start) return filter === "not-started";
  if (end !== null && now > end) return filter === "expired";

  if (filter === "active") return announcement.status;
  if (filter === "inactive-in-range") return !announcement.status;
  return false;
}

export function filterAnnouncements(
  announcements: Announcement[],
  filters: AnnouncementFilters,
  now: number,
): Announcement[] {
  const keyword = filters.keyword.trim().toLowerCase();
  return announcements.filter(announcement =>
    (filters.status === "all" || announcement.status === (filters.status === "enabled"))
      && matchesEffectiveFilter(announcement, filters.effective, now)
      && (filters.popup === "all" || announcement.is_popup === (filters.popup === "popup"))
      && (!keyword || announcement.title.toLowerCase().includes(keyword)),
  );
}
