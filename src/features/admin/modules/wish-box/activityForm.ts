import type { NoticeBlock } from "./activityNotice";
import type { ActivityDetail } from "./activityDetail.dto";
import { activityCategories, activityKinds, type PhotoItem } from "./activityList.dto";

export const fields = ["title", "act_category", "act_kind", "start_time", "end_time", "location", "content", "timeline_link"] as const;
export type Field = (typeof fields)[number];
export type Draft = Record<Field, string> & { timeline_enable: boolean };
export type FieldErrors = Partial<Record<Field, string>>;
type Category = (typeof activityCategories)[number];
type Kind = (typeof activityKinds)[number];
type BasicFields = Record<"title" | "start_time" | "end_time", string> & {
  act_category: Category;
  act_kind: Kind;
  location: string | null;
  content: string | null;
};
type TimelineLink = { timeline_link: string | null };
export type Media = { cover_img: PhotoItem | null; content_photo_list: PhotoItem[]; timeline_photo_list: PhotoItem[] };
export type NoticeWrite = { notice_enable?: boolean; notice_layout_config?: { left_ratio: number; right_ratio: number } | null; block_list?: NoticeBlock[] };
export type ActivityUpdate = Partial<BasicFields & TimelineLink> & Partial<Media> & NoticeWrite & { timeline_enable?: boolean };
export type ActivityCreate = BasicFields & TimelineLink & NoticeWrite & {
  cover_img: PhotoItem;
  content_photo_list: PhotoItem[];
  timeline_enable: boolean;
  timeline_photo_list: PhotoItem[];
};

export function makeDraft(detail?: ActivityDetail): Draft {
  return {
    title: detail?.title ?? "",
    act_category: detail?.act_category ?? "",
    act_kind: detail?.act_kind ?? "",
    start_time: detail?.start_time ?? "",
    end_time: detail?.end_time ?? "",
    location: detail?.location ?? "",
    content: detail?.content ?? "",
    timeline_link: detail?.timeline_link ?? "",
    timeline_enable: detail?.timeline_enable ?? false,
  };
}

function normalizeTime(value: string): string | undefined {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(value)) return;
  const seconds = value.length === 16 ? value + ":00" : value.slice(0, 19);
  const date = new Date(seconds + "Z");
  if (!Number.isFinite(date.valueOf()) || date.toJSON()?.slice(0, 19) !== seconds) return;
  return seconds;
}

function comparableTime(value: string) {
  return value.replace(/\.(\d*?)0+$/, (_, digits: string) => digits ? "." + digits : "");
}

function matchesValue(actual: unknown, expected: unknown): boolean {
  if (Array.isArray(expected)) return Array.isArray(actual) && actual.length === expected.length && expected.every((item, index) => matchesValue(actual[index], item));
  if (expected && typeof expected === "object") return !!actual && typeof actual === "object" && Object.entries(expected).every(([key, value]) => matchesValue((actual as Record<string, unknown>)[key], value));
  return actual === expected;
}

export function matchesActivityUpdate(detail: ActivityDetail, patch: ActivityUpdate) {
  return Object.entries(patch).every(([key, value]) => {
    const actual = detail[key as keyof ActivityUpdate];
    if ((key === "start_time" || key === "end_time") && typeof actual === "string" && typeof value === "string") {
      return comparableTime(actual) === value;
    }
    if (key === "cover_img" || key === "content_photo_list" || key === "timeline_photo_list") return matchesValue(actual, value);
    return actual === value;
  });
}

export function mapActivityForm(draft: Draft, initial: Draft | undefined, media: Media, original?: Media) {
  const changed = (field: Field) => !initial || draft[field] !== initial[field];
  const errors: FieldErrors = {};
  const starts = normalizeTime(draft.start_time);
  const ends = normalizeTime(draft.end_time);
  const category = activityCategories.find(value => value === draft.act_category);
  const kind = activityKinds.find(value => value === draft.act_kind);

  if (changed("title") && !draft.title.trim()) errors.title = "请输入活动标题。";
  if (changed("act_category") && !category) errors.act_category = "请选择活动分类。";
  if (changed("act_kind") && !kind) errors.act_kind = "请选择活动种类。";
  if (!initial || changed("start_time") || changed("end_time")) {
    if (!starts) errors.start_time = "请输入有效的北京时间。";
    if (!ends) errors.end_time = "请输入有效的北京时间。";
    const start = initial && starts === normalizeTime(initial.start_time) ? initial.start_time : starts;
    const end = initial && ends === normalizeTime(initial.end_time) ? initial.end_time : ends;
    if (starts && ends && start && end && comparableTime(start) >= comparableTime(end)) {
      errors.end_time = "结束时间必须晚于开始时间。";
    }
  }

  const patch: ActivityUpdate = {};
  if (changed("title")) patch.title = draft.title.trim();
  if (changed("act_category") && category) patch.act_category = category;
  if (changed("act_kind") && kind) patch.act_kind = kind;
  for (const field of ["location", "content"] as const) {
    if (changed(field)) patch[field] = draft[field].trim() ? draft[field] : null;
  }
  for (const [field, value] of [["start_time", starts], ["end_time", ends]] as const) {
    if (changed(field) && value && (!initial || normalizeTime(initial[field]) !== value)) patch[field] = value;
  }
  if (initial && draft.timeline_enable !== initial.timeline_enable) patch.timeline_enable = draft.timeline_enable;
  if (changed("timeline_link")) patch.timeline_link = draft.timeline_link || null;
  if (original) {
    if (JSON.stringify(media.cover_img) !== JSON.stringify(original.cover_img)) patch.cover_img = media.cover_img;
    if (JSON.stringify(media.content_photo_list) !== JSON.stringify(original.content_photo_list)) patch.content_photo_list = media.content_photo_list;
    if (JSON.stringify(media.timeline_photo_list) !== JSON.stringify(original.timeline_photo_list)) patch.timeline_photo_list = media.timeline_photo_list;
  }

  let create: ActivityCreate | undefined;
  if (!initial && media.cover_img && starts && ends && category && kind && !Object.keys(errors).length) {
    create = {
      title: draft.title.trim(), act_category: category, act_kind: kind,
      start_time: starts, end_time: ends, location: patch.location ?? null,
      content: patch.content ?? null, timeline_link: patch.timeline_link ?? null,
      cover_img: media.cover_img, content_photo_list: media.content_photo_list, timeline_enable: draft.timeline_enable, timeline_photo_list: media.timeline_photo_list,
    };
  }
  return { errors, patch, create };
}
