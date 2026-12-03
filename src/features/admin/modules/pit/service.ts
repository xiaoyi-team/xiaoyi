import { apiRequest } from "../../../../api/client";
export const categories = [
  "生日活动",
  "美术物料",
  "文案内容",
  "角色设定",
  "线下活动",
  "其他",
];
export const statuses = {
  unhandled: "未处理",
  modified: "已修改",
  responded: "有回应",
  unknown: "暂无状态",
};
export interface RecordInput {
  category_id: number;
  title: string;
  short_title: string;
  summary: string;
  event_overview: string | null;
  problem_points: string | null;
  demands: string | null;
  rights_copy: string | null;
  content: string | null;
  handling_status: "unhandled" | "modified" | "responded" | null;
  related_url: string | null;
  image_urls: string[];
}
export interface RightsRecord extends RecordInput {
  id: number;
  category_name: string;
  created_at: string;
  updated_at: string | null;
}
const gateway = { baseUrl: "" as const, responseType: "json" as const };
export async function listRecords(signal: AbortSignal, isAuthSessionCurrent?: () => boolean) {
  const result = await apiRequest<{ records: RightsRecord[] }>(
    "/api/v1/rights-records",
    { ...gateway, signal, isAuthSessionCurrent },
  );
  if (!Array.isArray(result.records)) throw new Error("维权列表响应格式不正确");
  return result.records;
}
export async function saveRecord(
  input: { id?: number; values: RecordInput },
  signal: AbortSignal,
  isAuthSessionCurrent?: () => boolean,
) {
  const result = await apiRequest<{ success: boolean; record: RightsRecord }>(
    `/api/v1/cms/rights-records${input.id ? `/${input.id}` : ""}`,
    {
      ...gateway,
      signal,
    isAuthSessionCurrent,
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input.values),
    },
  );
  if (!result.success || !result.record?.id)
    throw new Error("保存结果未确认，请刷新列表核实后再操作");
  return result.record;
}
export async function uploadEvidence(file: File, signal: AbortSignal, isAuthSessionCurrent?: () => boolean) {
  const body = new FormData();
  body.append("file", file);
  const result = await apiRequest<{ img_url: string }>(
    "/api/cms/upload/image",
    { baseUrl: "", signal, isAuthSessionCurrent, method: "POST", body, responseType: "json" },
  );
  if (!result.img_url || !/^https?:\/\//i.test(result.img_url))
    throw new Error("上传接口未返回有效图片地址");
  return result.img_url;
}
