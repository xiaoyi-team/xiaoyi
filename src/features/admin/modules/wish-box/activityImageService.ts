import { apiRequest } from "../../../../api/client";
import type { PhotoItem } from "./activityList.dto";

export async function uploadActivityImage(file: File, isCurrent: () => boolean): Promise<PhotoItem> {
  if (!isCurrent()) throw new Error("当前会话已失效。");
  const body = new FormData();
  body.append("file", file);
  const value = await apiRequest<unknown>("/api/cms/upload/image", { method: "POST", baseUrl: "", body, isAuthSessionCurrent: isCurrent });
  if (!isCurrent()) throw new Error("当前会话已失效。");
  if (!value || typeof value !== "object") throw new Error("上传响应格式不正确。");
  const item = value as Record<string, unknown>;
  if (![item.img_key, item.img_url, item.thumbnail_url].every(v => typeof v === "string" && v.trim().length > 0)) throw new Error("上传响应缺少图片信息。");
  for (const key of ["pos_x", "pos_y"] as const) {
    if (item[key] !== undefined && (!Number.isInteger(item[key]) || (item[key] as number) < 0 || (item[key] as number) > 100)) throw new Error("上传响应中的焦点位置无效。");
  }
  return { img_key: item.img_key as string, img_url: item.img_url as string, thumbnail_url: item.thumbnail_url as string,
    ...(item.pos_x === undefined ? {} : { pos_x: item.pos_x as number }),
    ...(item.pos_y === undefined ? {} : { pos_y: item.pos_y as number }) };
}
