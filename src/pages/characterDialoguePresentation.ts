export const longDialogueSample = '我今天特别爱笑吗？一想到有人为我花了这么多心思，随时都不忘祝我一句今天快乐岁岁快乐永远快乐，嘴角就怎么也压不下来了。';
export type DialogueMode = 'whole' | 'clauses' | 'typing';
function dialogueCharacters(content: string) {
  return Array.from(new Intl.Segmenter('zh-CN', { granularity: 'grapheme' }).segment(content), part => part.segment);
}
export function wrapDialogueText(content: string) {
  return content.replace(/\r\n?/g, '\n').split('\n').map(line => {
    const characters = dialogueCharacters(line);
    const lines: string[] = [];
    for (let start = 0; start < characters.length; start += 20) lines.push(characters.slice(start, start + 20).join(''));
    return lines.join('\n');
  }).join('\n');
}
export function dialogueFrame(content: string, mode: DialogueMode, elapsed: number) {
  const points = dialogueCharacters(content);
  const fade = 250;
  if (!content) return { text: '', visible: false, fading: false };
  let text = content;
  let duration = Math.max(4000, points.length * 130);
  if (mode === 'typing') {
    const typingTime = points.length * 65;
    text = points.slice(0, Math.min(points.length, 1 + Math.floor(elapsed / 65))).join('');
    duration = typingTime + Math.max(2500, points.length * 70);
  }
  if (mode === 'clauses') {
    const clauses = (content.match(/[^，,]+[，,]?|[，,]/gu) ?? [content]).map(s => s.trim()).filter(Boolean);
    let start = 0;
    duration = 0;
    for (const clause of clauses) {
      const hold = Math.max(1800, Array.from(clause).length * 160);
      if (elapsed >= start) text = clause;
      start += hold;
      duration += hold;
    }
  }
  return { text, visible: elapsed < duration + fade, fading: elapsed >= duration };
}
