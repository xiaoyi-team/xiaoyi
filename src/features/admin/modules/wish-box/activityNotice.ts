import type { ActivityDetail } from "./activityDetail.dto";

export type NoticeBlock = { id?: number; sort: number; title?: string | null; content?: string | null; font_size?: string | null; font_color?: string | null; font_weight?: string | null };
export type NoticeDraft = { enabled: boolean; layout: { left_ratio: number; right_ratio: number } | null; layoutChanged: boolean; blocks: NoticeBlock[]; blocksChanged: boolean };
export function validLayout(value: unknown): value is { left_ratio: number; right_ratio: number } {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return typeof v.left_ratio === "number" && typeof v.right_ratio === "number" && Number.isFinite(v.left_ratio) && Number.isFinite(v.right_ratio) && v.left_ratio >= 0.1 && v.left_ratio <= 0.9 && v.right_ratio >= 0.1 && v.right_ratio <= 0.9;
}
export function makeNotice(detail?: ActivityDetail): NoticeDraft {
  return { enabled: detail?.notice_enable ?? false, layout: detail && validLayout(detail.notice_layout_config) ? { left_ratio: detail.notice_layout_config.left_ratio, right_ratio: detail.notice_layout_config.right_ratio } : null, layoutChanged: false,
    blocks: detail?.block_list.map(({ id, sort, title, content, font_size, font_color, font_weight }) => ({ id, sort, title, content, ...(font_size === undefined ? {} : { font_size }), ...(font_color === undefined ? {} : { font_color }), ...(font_weight === undefined ? {} : { font_weight }) })) ?? [], blocksChanged: false };
}

export function blockMissingField(block: NoticeBlock): "title" | "content" | undefined {
  const title = !!block.title?.trim();
  const content = !!block.content?.trim();
  return title === content ? undefined : title ? "content" : "title";
}

export function effectiveNoticeBlocks(blocks: NoticeBlock[]) {
  return blocks.filter(block => !!block.title?.trim() || !!block.content?.trim());
}

const blockFields = ["sort", "title", "content", "font_size", "font_color", "font_weight"] as const;

function sameBlockFields(left: Record<string, unknown>, right: Record<string, unknown>, fields: readonly string[]) {
  return fields.every(field => Object.hasOwn(left, field) === Object.hasOwn(right, field) && left[field] === right[field]);
}

export function noticeBlocksChanged(original: ActivityDetail["block_list"], current: NoticeBlock[]) {
  if (original.length !== current.length) return true;
  const originalById = new Map(original.map(block => [block.id, block]));
  for (const block of current) {
    if (block.id === undefined) return true;
    const initial = originalById.get(block.id);
    if (!initial || !sameBlockFields(initial, block, blockFields)) return true;
    originalById.delete(block.id);
  }
  return originalById.size > 0;
}

const snapshotFields = ["record_id", "sort", "title", "content", "font_size", "font_color", "font_weight"] as const;

export function matchesNoticeBlockSnapshot(original: ActivityDetail["block_list"], latest: ActivityDetail["block_list"]) {
  if (original.length !== latest.length) return false;
  const latestById = new Map(latest.map(block => [block.id, block]));
  for (const block of original) {
    const current = latestById.get(block.id);
    if (!current || !snapshotFields.every(field =>
      Object.hasOwn(block, field) === Object.hasOwn(current, field) && block[field] === current[field],
    )) return false;
    latestById.delete(block.id);
  }
  return latestById.size === 0;
}

function matchesSubmittedBlock(expected: NoticeBlock, actual: ActivityDetail["block_list"][number]) {
  return blockFields.every(field => expected[field] === undefined || actual[field] === expected[field]);
}

function matchesNewBlocks(expected: NoticeBlock[], actual: ActivityDetail["block_list"]) {
  const assigned = new Map<number, NoticeBlock>();

  // Reassign a previous match when an omitted field allows more than one candidate.
  function assign(block: NoticeBlock, visited: Set<number>): boolean {
    for (const candidate of actual) {
      if (visited.has(candidate.id) || !matchesSubmittedBlock(block, candidate)) continue;
      visited.add(candidate.id);
      const previous = assigned.get(candidate.id);
      if (previous && !assign(previous, visited)) continue;
      assigned.set(candidate.id, block);
      return true;
    }
    return false;
  }

  return expected.every(block => assign(block, new Set()));
}

export function matchesNotice(detail: ActivityDetail, expected: { notice_enable?: boolean; notice_layout_config?: { left_ratio: number; right_ratio: number } | null; block_list?: NoticeBlock[] }, oldIds: number[]) {
  if (expected.notice_enable !== undefined && detail.notice_enable !== expected.notice_enable) return false;
  if (expected.notice_layout_config === null && detail.notice_layout_config !== null) return false;
  if (expected.notice_layout_config && (!validLayout(detail.notice_layout_config) || Math.abs(detail.notice_layout_config.left_ratio - expected.notice_layout_config.left_ratio) > 1e-9 || Math.abs(detail.notice_layout_config.right_ratio - expected.notice_layout_config.right_ratio) > 1e-9)) return false;
  if (!expected.block_list) return true;
  if (detail.block_list.length !== expected.block_list.length) return false;
  const newBlocks = expected.block_list.filter(b => b.id === undefined);
  const signatures = newBlocks.map(({ sort, title, content, font_size, font_color, font_weight }) => JSON.stringify([sort, title, content, font_size, font_color, font_weight]));
  if (new Set(signatures).size !== signatures.length) return false;
  const ids = detail.block_list.map(b => b.id);
  if (ids.some(id => !Number.isInteger(id) || id <= 0) || new Set(ids).size !== ids.length) return false;
  const actualById = new Map(detail.block_list.map(block => [block.id, block]));
  for (const [index, block] of expected.block_list.entries()) {
    const actual = detail.block_list[index];
    if (actual.record_id !== detail.id || actual.sort !== block.sort ||
        (index > 0 && actual.sort < detail.block_list[index - 1].sort)) return false;
    if (block.id === undefined) continue;
    const existing = actualById.get(block.id);
    if (!existing || !matchesSubmittedBlock(block, existing)) return false;
    actualById.delete(block.id);
  }

  const previousIds = new Set(oldIds);
  const unassigned = [...actualById.values()];
  if (unassigned.some(block => previousIds.has(block.id))) return false;
  return matchesNewBlocks(newBlocks, unassigned);
}
