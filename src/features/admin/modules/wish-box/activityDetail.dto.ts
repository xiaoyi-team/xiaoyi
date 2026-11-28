import type { SupportRecordListOut } from "./activityList.dto";

export interface SupportRecordBlockOut {
  id: number;
  record_id: number;
  sort: number;
  title: string | null;
  content: string | null;
  font_size: string | null;
  font_color: string | null;
  font_weight: string | null;
}

export interface SupportRecordDetailOut extends SupportRecordListOut {
  content: string | null;
  block_list: SupportRecordBlockOut[];
}

// Historical responses may omit style fields, for which the front end uses CSS defaults.
export type ActivityDetail = Omit<SupportRecordDetailOut, "block_list"> & {
  block_list: (Omit<SupportRecordBlockOut, "font_size" | "font_color" | "font_weight"> &
    Partial<Pick<SupportRecordBlockOut, "font_size" | "font_color" | "font_weight">>)[];
};
