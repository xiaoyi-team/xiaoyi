import { apiRequest } from "../../../../api/client";
export interface Cover {
  img_key: string;
  img_url: string;
  thumbnail_url: string;
  pos_x: number;
  pos_y: number;
  /** 图在正方形框内的放大倍数，1 = 恰好铺满（拉到最大）；保存时随 cover_img 提交，需后端保留此字段。 */
  scale?: number;
}
export interface GoodsInput {
  goods_name: string;
  category: string;
  series_name: string;
  size: string;
  price: number;
  cover_img: Cover;
  sort_time: string;
}
export interface Goods extends GoodsInput {
  id: number;
}
export interface GoodsPage {
  list: Goods[];
  total: number;
  page: number;
  size: number;
  pages: number;
}
const core = { baseUrl: "" as const, responseType: "json" as const };
export async function uploadCover(file: File, signal: AbortSignal, isAuthSessionCurrent: () => boolean): Promise<Cover> {
  const body = new FormData();
  body.append('file', file);
  const result = await apiRequest<Partial<Cover>>('/api/cms/upload/image', {
    ...core, method: 'POST', body, signal, isAuthSessionCurrent,
  });
  if (!result.img_key?.trim() || !result.img_url || !result.thumbnail_url ||
      !/^https?:\/\//i.test(result.img_url) || !/^https?:\/\//i.test(result.thumbnail_url)) {
    throw new Error('上传响应缺少有效的图片信息，请重试');
  }
  return { img_key: result.img_key, img_url: result.img_url, thumbnail_url: result.thumbnail_url, pos_x: 50, pos_y: 50, scale: 1 };
}
export async function listGoods(
  params: { keyword: string; category?: string; page: number },
  signal: AbortSignal,
  isAuthSessionCurrent?: () => boolean,
) {
  const query = new URLSearchParams({
    keyword: params.keyword,
    page: String(params.page),
    sort: "newest",
    filter_mode: "all",
  });
  if (params.category) query.set("category", params.category);
  const result = await apiRequest<GoodsPage>(`/api/candy/goods/list?${query}`, {
    ...core,
    signal,
    isAuthSessionCurrent,
  });
  if (
    !Array.isArray(result.list) ||
    !Number.isInteger(result.total) ||
    !Number.isInteger(result.size)
  )
    throw new Error("图鉴列表响应格式不正确");
  return result;
}
export async function getGoods(id: number, signal: AbortSignal, isAuthSessionCurrent?: () => boolean) {
  return apiRequest<Goods>(`/api/candy/goods/${id}`, { ...core, signal, isAuthSessionCurrent });
}
export async function saveGoods(
  input: { id?: number; values: GoodsInput },
  signal: AbortSignal,
  isAuthSessionCurrent?: () => boolean,
) {
  const result = await apiRequest<{ code: number; msg: string }>(
    input.id
      ? `/api/candy/admin/goods/${input.id}`
      : "/api/candy/admin/goods/add",
    {
      ...core,
      signal,
    isAuthSessionCurrent,
      method: input.id ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input.values),
    },
  );
  if (result.code !== 200) throw new Error(result.msg || "谷子保存失败");
  return result;
}
export async function removeGoods(id: number, signal: AbortSignal, isAuthSessionCurrent?: () => boolean) {
  const result = await apiRequest<{ code: number; msg: string }>(
    `/api/candy/admin/goods/${id}`,
    { ...core, signal, isAuthSessionCurrent, method: "DELETE" },
  );
  if (result.code !== 200) throw new Error(result.msg || "删除失败");
  return result;
}

export async function importGoods(file: File, signal: AbortSignal, isAuthSessionCurrent?: () => boolean) {
  const body = new FormData();
  body.append("file", file);
  const result = await apiRequest<unknown>("/api/candy/admin/goods/import", {
    ...core,
    signal,
    isAuthSessionCurrent,
    method: "POST",
    body,
  });
  if (!result || typeof result !== "object")
    throw new Error("导入响应格式不正确，请刷新核对图鉴数据，避免重复导入");
  if ("code" in result && result.code !== 200)
    throw new Error("msg" in result ? String(result.msg) : "导入失败");
  if ("success" in result && result.success === false)
    throw new Error("导入失败，请核对文件内容");
  return result;
}
export async function downloadTemplate(signal: AbortSignal, isAuthSessionCurrent?: () => boolean) {
  const file = await apiRequest<Blob>(
    "/api/candy/admin/goods/import_template",
    { baseUrl: "" as const, responseType: "blob", signal, isAuthSessionCurrent },
  );
  if (!file?.size) throw new Error("模板文件为空");
  if (file.type.includes("json") || file.type.includes("html"))
    throw new Error("模板接口未返回可下载文件，请联系接口负责人");
  return file;
}
