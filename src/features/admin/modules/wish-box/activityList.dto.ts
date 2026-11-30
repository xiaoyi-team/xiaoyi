export const activityCategories = ["线上", "线下", "周边制品"] as const;
export const activityKinds = ["生日", "节日", "联动", "纪念", "特别企划", "其他"] as const;
export const activityStatuses = ["not_start", "ongoing", "finished"] as const;

export interface ActivityListFilters {
  year?: string;
  act_category?: (typeof activityCategories)[number];
  act_kind?: (typeof activityKinds)[number];
  act_status?: (typeof activityStatuses)[number];
}

export interface PhotoItem {
  img_key: string;
  img_url: string;
  thumbnail_url: string;
  pos_x?: number;
  pos_y?: number;
}

export interface SupportRecordListOut {
  id: number;
  title: string;
  start_time: string;
  end_time: string;
  act_category: string;
  act_kind: string;
  location: string | null;
  cover_img: PhotoItem | null;
  content_photo_list: PhotoItem[];
  timeline_enable: boolean;
  timeline_photo_list: PhotoItem[];
  timeline_link: string | null;
  notice_enable: boolean;
  notice_is_show: boolean;
  notice_layout_config: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}
