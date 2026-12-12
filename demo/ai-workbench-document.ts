export const reviewEndpoint = '/api/workbench/review';
export const maxDocumentBytes = 64 * 1024;
export const maxInstructionLength = 8000;
export const documentExtension = /\.(md|markdown|txt)$/i;

export type ReviewChange = { id: string; title: string; before: string; after: string };
export type DocumentChange = ReviewChange & { start: number; end: number };
export type UploadedDocument = { id: string; name: string; source: string; revision: number; bom: boolean };
export type ReviewDecision = 'accepted' | 'rejected';
export type ReviewDecisions = Partial<Record<string, ReviewDecision>>;

export function normalizeLineEndings(text: string) {
  return text.replace(/\r\n/g, '\n');
}

export async function readDocument(file: File) {
  if (!documentExtension.test(file.name) || file.size > maxDocumentBytes) {
    throw new Error('仅支持 64 KiB 以内的 Markdown 或 TXT。');
  }
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(await file.arrayBuffer());
  } catch {
    throw new Error('文件无法按 UTF-8 读取。');
  }
  const bom = text.startsWith('\uFEFF');
  const source = bom ? text.slice(1) : text;
  if (!source.trim() || source.includes('\0')) throw new Error('文件为空或包含非文本内容。');
  return { name: file.name, source, bom, revision: 0 };
}

/** Anchor each change to one exact source range before it can be reviewed or applied. */
export function locateEdits(source: string, payload: unknown): DocumentChange[] {
  const edits = (payload as { edits?: unknown } | null)?.edits;
  if (!Array.isArray(edits) || edits.length > 24) throw new Error('审阅建议格式不正确。');
  const normalized = normalizeLineEndings(source);
  const crlfOffsets = Array.from(source.matchAll(/\r\n/g), (match, index) => match.index - index);
  const rawOffset = (offset: number) => offset + crlfOffsets.filter(crlf => crlf < offset).length;
  const documentEol = source.match(/\r?\n/)?.[0] ?? '\n';

  const changes = edits.map((entry: unknown, index) => {
    const edit = entry as { title?: unknown; before?: unknown; after?: unknown } | null;
    if (!edit || typeof edit.title !== 'string' || !edit.title.trim() || edit.title.length > 120 ||
        typeof edit.before !== 'string' || !edit.before || edit.before.length > 4000 ||
        typeof edit.after !== 'string' || edit.after.length > 8000 || edit.after.includes('\0')) {
      throw new Error('审阅建议格式不正确。');
    }
    const before = normalizeLineEndings(edit.before);
    const after = normalizeLineEndings(edit.after);
    const offset = normalized.indexOf(before);
    if (offset < 0 || normalized.indexOf(before, offset + 1) !== -1 || before === after) {
      throw new Error('审阅建议无法唯一定位到原文，请重试。');
    }
    const start = rawOffset(offset);
    const end = rawOffset(offset + before.length);
    const original = source.slice(start, end);
    const eol = original.match(/\r?\n/)?.[0] ?? documentEol;
    return { id: String(index + 1), title: edit.title, start, end, before: original, after: after.replace(/\n/g, eol) };
  }).sort((a, b) => a.start - b.start);

  if (changes.some((edit, index) => index > 0 && edit.start < changes[index - 1].end)) {
    throw new Error('审阅建议包含重叠修改，请重试。');
  }
  return changes;
}

export function applyDecisions(source: string, changes: readonly DocumentChange[], decisions: ReviewDecisions) {
  let from = 0;
  const segments: string[] = [];
  for (const change of changes) {
    if (decisions[change.id] !== 'accepted') continue;
    segments.push(source.slice(from, change.start), change.after);
    from = change.end;
  }
  segments.push(source.slice(from));
  return segments.join('');
}

export function downloadDocument(file: UploadedDocument) {
  const type = /\.txt$/i.test(file.name) ? 'text/plain;charset=utf-8' : 'text/markdown;charset=utf-8';
  const url = URL.createObjectURL(new Blob([file.bom ? '\uFEFF' : '', file.source], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
