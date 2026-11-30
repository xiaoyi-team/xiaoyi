import { apiRequest } from "../../../../api/client";
export interface VoteOption {
  id?: number;
  content: string;
  vote_count?: number;
}
export interface VoteInput {
  vote_id?: number;
  title: string;
  description: string;
  selection_mode: "single" | "multiple";
  options: VoteOption[];
  deadline: string;
}
export interface Vote {
  id: number;
  title: string;
  description: string;
  selection_mode: "single" | "multiple";
  options: VoteOption[];
  deadline: string;
  status: "ongoing" | "ended";
  total_votes: number;
}
const gateway = { baseUrl: "" as const, responseType: "json" as const };
export async function listVotes(signal: AbortSignal, isAuthSessionCurrent?: () => boolean) {
  const result = await apiRequest<{ votes: Vote[] }>(
    "/api/v1/votes?status=all",
    { ...gateway, signal, isAuthSessionCurrent, cache: "no-store" },
  );
  if (!Array.isArray(result.votes)) throw new Error("投票列表响应格式不正确");
  return result.votes;
}
export function validateVote(values: VoteInput) {
  const length = (text: string) => Array.from(text.trim()).length;
  if (!length(values.title) || length(values.title) > 15)
    throw new Error("标题需为1～15个字符");
  if (length(values.description) > 48) throw new Error("介绍不能超过48个字符");
  if (values.options.length < 2) throw new Error("至少配置两个选项");
  const contents = values.options.map((option) =>
    option.content.trim().toLowerCase(),
  );
  if (contents.some((content) => !content || length(content) > 200))
    throw new Error("每个选项需为1～200个字符");
  if (new Set(contents).size !== contents.length)
    throw new Error("选项内容不能重复（忽略大小写）");
  if (Number.isNaN(Date.parse(values.deadline)))
    throw new Error("请填写有效截止时间");
}
export async function saveVote(values: VoteInput, signal: AbortSignal, isAuthSessionCurrent?: () => boolean) {
  validateVote(values);
  const result = await apiRequest<{ success: boolean; vote: Vote }>(
    "/api/v1/cms/votes/save",
    {
      ...gateway,
      signal,
    isAuthSessionCurrent,
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...values,
        title: values.title.trim(),
        description: values.description.trim(),
        options: values.options.map(({ id, content }) => ({
          ...(id ? { id } : {}),
          content: content.trim(),
        })),
      }),
    },
  );
  if (!result.success || !result.vote?.id)
    throw new Error("保存结果未确认，请刷新列表核实后再操作");
  return result.vote;
}
export function beijingInput(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() + 8 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 16);
}
