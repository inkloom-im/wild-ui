export type DiffDecision = 'pending' | 'accepted' | 'rejected';

export interface DiffReview {
  decisions: readonly DiffDecision[];
  pending: number;
  result: string;
}

export interface DiffBlock {
  oldStart: number;
  newStart: number;
  before: string[];
  after: string[];
  /** Unchanged context has no decision. */
  index?: number;
}

// Compute a longest common subsequence on the changed middle only. Bound the
// matrix for large pasted inputs, falling back to one replacement for that span.
function align(left: string[], right: string[]) {
  let start = 0, endA = left.length, endB = right.length;
  while (start < endA && start < endB && left[start] === right[start]) start++;
  while (endA > start && endB > start && left[endA - 1] === right[endB - 1]) {
    endA--;
    endB--;
  }
  const blocks: DiffBlock[] = [];
  let a = 0, b = 0;
  function emit(toA: number, toB: number, equal: boolean) {
    if (toA === a && toB === b) return;
    blocks.push({ oldStart: a + 1, newStart: b + 1, before: left.slice(a, toA), after: right.slice(b, toB),
      index: equal ? undefined : 0 });
    a = toA;
    b = toB;
  }
  emit(start, start, true);
  const width = endB - start + 1;
  const size = (endA - start + 1) * width;
  if (a < endA && b < endB && size <= 1_000_000) {
    const lengths = new Uint32Array(size);
    for (let i = endA - 1; i >= start; i--) {
      for (let j = endB - 1; j >= start; j--) {
        const k = (i - start) * width + j - start;
        lengths[k] = left[i] === right[j] ? 1 + lengths[k + width + 1] : Math.max(lengths[k + width], lengths[k + 1]);
      }
    }
    let i = a, j = b;
    while (i < endA && j < endB) {
      const k = (i - start) * width + j - start;
      if (left[i] !== right[j]) {
        if (lengths[k + width] >= lengths[k + 1]) i++;
        else j++;
      } else {
        emit(i, j, false);
        do { i++; j++; } while (i < endA && j < endB && left[i] === right[j]);
        emit(i, j, true);
      }
    }
  }
  emit(endA, endB, false);
  emit(left.length, right.length, true);
  return blocks;
}

const words = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('zh', { granularity: 'word' }) : undefined;
function tokenize(value: string) {
  return words ? Array.from(words.segment(value), item => item.segment) : Array.from(value);
}

export function wordDiff(before: string, after: string) {
  return align(tokenize(before), tokenize(after));
}

export function compareDocuments(kind: 'code' | 'text', before: string, after: string) {
  // Keep separators with the original unit so a mixed review preserves whitespace and final newlines.
  const pattern = kind === 'code' ? /[^\r\n]*(?:\r\n?|\n)|[^\r\n]+$/g
    : /[^。！？\r\n]*[。！？]+(?:\r\n?|\n)?|[^。！？\r\n]*(?:\r\n?|\n)|[^。！？\r\n]+$/g;
  const runs = align(before.match(pattern) ?? [], after.match(pattern) ?? []);
  let count = 0;
  const blocks = runs.flatMap(block => {
    if (block.index === undefined) return [block];
    if (kind === 'code' || block.before.length !== block.after.length) return [{ ...block, index: count++ }];
    // Adjacent rewritten sentences are independently reviewable.
    return block.before.map((line, offset) => ({
      oldStart: block.oldStart + offset, newStart: block.newStart + offset,
      before: [line], after: [block.after[offset]], index: count++,
    }));
  });
  return { blocks, count };
}

export function mergeReview(blocks: DiffBlock[], decisions: readonly DiffDecision[]): DiffReview {
  const result = blocks.map(block =>
    (block.index !== undefined && decisions[block.index] === 'accepted' ? block.after : block.before).join('')
  ).join('');
  return { decisions, result, pending: decisions.filter(item => item === 'pending').length };
}
