import type { TextMark } from "@/types/builder";

type MarkKind = TextMark["kind"];
type TextRange = Pick<TextMark, "start" | "end">;

export function normalizeTextLink(input: string): string | undefined {
  const href = input.trim();
  if (!href || /[\s\\\u0000-\u001f\u007f]/u.test(href)) return;
  if (/^(?:\/(?!\/)|#)/.test(href)) return href;
  if (/^(?:mailto|tel):.+/i.test(href)) return href;

  // Accept a bare domain as a shortcut for HTTPS.
  const absolute = /^[\w-]+(?:\.[\w-]+)+(?:[:/?#]|$)/u.test(href) ? `https://${href}` : href;
  if (!/^https?:\/\//i.test(absolute)) return;
  try {
    const url = new URL(absolute);
    if (url.hostname && !url.username && !url.password) return absolute;
  } catch { /* An incomplete or invalid URL stays in the input for correction. */ }
}

function splitsCharacter(content: string, index: number) {
  return /[\uD800-\uDBFF]/.test(content.charAt(index - 1)) && /[\uDC00-\uDFFF]/.test(content.charAt(index));
}

export function readTextMarks(content: string, value: unknown): TextMark[] {
  if (!Array.isArray(value)) return [];
  const byKind: Record<MarkKind, TextMark[]> = { bold: [], italic: [], link: [] };
  for (const mark of value) {
    if (!mark || typeof mark !== "object") continue;
    const { kind, start, end, href } = mark;
    if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end > content.length ||
      start >= end || splitsCharacter(content, start) || splitsCharacter(content, end)) continue;
    if (kind === "bold" || kind === "italic") {
      const styleKind: "bold" | "italic" = kind;
      byKind[styleKind].push({ kind: styleKind, start, end });
    }
    if (kind === "link" && typeof href === "string") {
      const link = normalizeTextLink(href);
      if (link) byKind.link.push({ kind, start, end, href: link });
    }
  }

  return Object.values(byKind).flatMap(marks => {
    const result: TextMark[] = [];
    for (const mark of marks.sort((a, b) => a.start - b.start || a.end - b.end)) {
      const last = result.at(-1);
      if (last && last.end >= mark.start && (last.kind !== "link" || (mark.kind === "link" && last.href === mark.href))) {
        last.end = Math.max(last.end, mark.end);
      } else if (!last || mark.end > last.end) {
        result.push({ ...mark, start: Math.max(mark.start, last?.end ?? 0) });
      }
    }
    return result;
  });
}

export function getSelectionMark(marks: TextMark[], { start, end }: TextRange, kind: MarkKind) {
  if (start === end) return;
  return marks.find(mark => mark.kind === kind && mark.start <= start && mark.end >= end);
}

export function setSelectionMark(content: string, marks: TextMark[], range: TextRange, kind: MarkKind, mark?: TextMark) {
  if (range.start === range.end) return marks;
  const next = marks.flatMap(current => {
    if (current.kind !== kind || current.end <= range.start || current.start >= range.end) return [current];
    return [
      { ...current, end: Math.min(current.end, range.start) },
      { ...current, start: Math.max(current.start, range.end) },
    ];
  });
  if (mark) next.push(mark);
  return readTextMarks(content, next);
}

export function moveTextMarks(before: string, after: string, marks: TextMark[], caret: number) {
  if (before === after || !marks.length) return marks;
  // Use the caret to locate edits in repeated text, where a string-only diff is ambiguous.
  let suffix = 0;
  while (suffix < Math.min(before.length, after.length - caret) &&
    before[before.length - suffix - 1] === after[after.length - suffix - 1]) suffix++;
  if (splitsCharacter(before, before.length - suffix) || splitsCharacter(after, after.length - suffix)) suffix--;
  let start = 0;
  while (start < Math.min(before.length - suffix, after.length - suffix) && before[start] === after[start]) start++;
  if (splitsCharacter(before, start) || splitsCharacter(after, start)) start--;
  const oldEnd = before.length - suffix;
  const newEnd = after.length - suffix;
  const delta = newEnd - oldEnd;
  return readTextMarks(after, marks.flatMap(mark => {
    const pieces: TextMark[] = [];
    if (mark.start < start) pieces.push({ ...mark, end: Math.min(mark.end, start) });
    if (mark.end > oldEnd) pieces.push({ ...mark, start: Math.max(mark.start, oldEnd) + delta, end: mark.end + delta });
    const coversChange = oldEnd === start
      ? mark.start < start && mark.end > start
      : mark.start <= start && mark.end >= oldEnd;
    if (coversChange && newEnd > start) pieces.push({ ...mark, start, end: newEnd });
    return pieces;
  }));
}

export function getTextRuns(content: string, marks?: TextMark[]) {
  const events = readTextMarks(content, marks).flatMap(mark => [
    { offset: mark.start, mark, starts: true },
    { offset: mark.end, mark, starts: false },
  ]).sort((a, b) => a.offset - b.offset || Number(a.starts) - Number(b.starts));
  const active: Partial<Record<MarkKind, TextMark>> = {};
  const runs = [];
  let start = 0;
  const run = (end: number) => ({
    start,
    text: content.slice(start, end),
    bold: !!active.bold,
    italic: !!active.italic,
    href: active.link?.kind === "link" ? active.link.href : undefined,
  });
  for (const event of events) {
    if (event.offset > start) runs.push(run(event.offset));
    start = event.offset;
    if (event.starts) active[event.mark.kind] = event.mark;
    else delete active[event.mark.kind];
  }
  if (start < content.length) runs.push(run(content.length));
  return runs;
}
