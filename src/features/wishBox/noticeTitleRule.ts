export const NOTICE_TITLE_MAX_CHARACTERS = 10;

export function noticeTitleLength(value: string) {
  return Array.from(value).length;
}
