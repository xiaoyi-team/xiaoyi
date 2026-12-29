export const NICKNAME_RULE_TEXT = '昵称为1—16个字符，仅支持中文、英文字母和数字，不支持空格、特殊符号或Emoji。';
export function validateNickname(value: string): string {
  if (!value.trim()) throw new Error('昵称不能为空或仅包含空格');
  if (Array.from(value).length > 16) throw new Error('昵称不能超过16个字符');
  if (!/^[\p{Script=Han}A-Za-z0-9]+$/u.test(value)) {
    throw new Error('昵称仅支持中文、英文字母和数字，不支持空格、特殊符号或Emoji');
  }
  return value;
}
