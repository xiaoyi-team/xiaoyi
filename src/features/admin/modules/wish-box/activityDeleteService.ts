import { apiRequest } from "../../../../api/client";

/** Sends one authenticated delete request. Callers must check eligibility first. */
export async function deleteActivity(recordId: number, signal: AbortSignal, isCurrent: () => boolean): Promise<void> {
  if (!Number.isSafeInteger(recordId) || recordId <= 0) throw new Error("活动编号无效。");
  const response = await apiRequest<unknown>(`/api/cms/support_record/${recordId}`, {
    method: "DELETE", baseUrl: "", signal, isAuthSessionCurrent: isCurrent,
  });
  if (typeof response !== "object" || response === null || Array.isArray(response)
    || (response as Record<string, unknown>).msg !== "删除成功") {
    throw new Error("无法确认删除结果，请核实活动状态。");
  }
}
