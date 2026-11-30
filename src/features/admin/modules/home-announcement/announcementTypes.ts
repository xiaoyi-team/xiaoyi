export interface CreateAnnouncementRequest {
  title: string;
  content: string;
  is_popup: boolean;
  effective_start_at?: string;
  effective_end_at?: string;
  status: boolean;
}

export interface Announcement {
  id: number;
  title: string;
  content: string;
  version: number;
  is_popup: boolean;
  effective_date: string;
  created_at: string;
  updated_at: string;
  effective_start_at: string;
  effective_end_at: string | null;
  status: boolean;
}

export interface CreateAnnouncementResponse {
  success: boolean;
  announcement: Announcement;
}

export interface AnnouncementListResponse {
  announcements: Announcement[];
  total: number;
}

export interface UpdateAnnouncementRequest {
  title?: string;
  content?: string;
  is_popup?: boolean;
  effective_start_at?: string;
  effective_end_at?: string | null;
  expected_version: number;
}
export interface UpdateAnnouncementResponse {
  success: true;
  updated: boolean;
  announcement: Announcement;
}

export interface UpdateAnnouncementStatusRequest {
  status: boolean;
}
