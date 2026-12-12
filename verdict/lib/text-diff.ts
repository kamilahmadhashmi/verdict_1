export interface TextChange {
  kind: "same" | "removed" | "added";
  text: string;
}

export interface TextComparison {
  changes: TextChange[];
  coarse: boolean;
}

const MAX_TOKENS = 256;
const MAX_DETAILED_CHARACTERS = 8192;

export function compareText(previous: string, current: string): TextComparison {
  if (previous === current) return { changes: [{ kind: "same", text: current }], coarse: false };
  const replacement = (): TextComparison => ({
    changes: [
      ...(previous ? [{ kind: "removed" as const, text: previous }] : []),
      ...(current ? [{ kind: "added" as const, text: current }] : []),
    ],
    coarse: true,
  });
  if (previous.length + current.length > MAX_DETAILED_CHARACTERS) return replacement();
  const tokens = (value: string) => value.match(/\s+|[\p{L}\p{N}_]+|[^\s\p{L}\p{N}_]/gu) ?? [];
  const before = tokens(previous);
  const after = tokens(current);
  // Bound the quadratic matrix. Large evidence remains visible as a whole replacement.
  if (before.length > MAX_TOKENS || after.length > MAX_TOKENS) return replacement();
  const stride = after.length + 1;
  const lengths = new Uint16Array((before.length + 1) * stride);
  for (let i = before.length - 1; i >= 0; i--) {
    for (let j = after.length - 1; j >= 0; j--) {
      lengths[i * stride + j] = before[i] === after[j]
        ? 1 + lengths[(i + 1) * stride + j + 1]
        : Math.max(lengths[(i + 1) * stride + j], lengths[i * stride + j + 1]);
    }
  }
  const changes: TextChange[] = [];
  const append = (kind: TextChange["kind"], text: string) => {
    const last = changes.at(-1);
    if (last?.kind === kind) last.text += text;
    else changes.push({ kind, text });
  };
  let i = 0;
  let j = 0;
  while (i < before.length || j < after.length) {
    if (i < before.length && j < after.length && before[i] === after[j]) {
      append("same", before[i++]);
      j++;
    } else if (i < before.length && (j === after.length || lengths[(i + 1) * stride + j] >= lengths[i * stride + j + 1])) {
      append("removed", before[i++]);
    } else {
      append("added", after[j++]);
    }
  }
  return { changes, coarse: false };
}
