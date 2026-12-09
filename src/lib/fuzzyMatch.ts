export function scoreFuzzyMatch(query: string, target: string): number {
  const q = query.trim().toLowerCase();
  const t = target.trim().toLowerCase();

  if (!q) {
    return 1;
  }
  if (!t) {
    return 0;
  }
  if (t === q) {
    return 100;
  }
  if (t.startsWith(q)) {
    return 90 - Math.min(20, (t.length - q.length) * 0.5);
  }
  const substringIdx = t.indexOf(q);
  if (substringIdx !== -1) {
    return 75 - Math.min(25, substringIdx * 1.2);
  }

  let qIdx = 0;
  let consecutive = 0;
  let score = 0;

  for (let tIdx = 0; tIdx < t.length && qIdx < q.length; tIdx += 1) {
    if (t[tIdx] === q[qIdx]) {
      qIdx += 1;
      consecutive += 1;
      score += 4 + consecutive * 2;
    } else {
      consecutive = 0;
    }
  }

  if (qIdx < q.length) {
    return 0;
  }

  return Math.min(60, Math.max(1, score));
}

export function rankFuzzyItems<T>(
  items: T[],
  query: string,
  getText: (item: T) => string,
  limit = 16,
): T[] {
  const trimmed = query.trim();
  if (!trimmed) {
    return items.slice(0, limit);
  }

  return items
    .map((item, idx) => ({ item, idx, score: scoreFuzzyMatch(trimmed, getText(item)) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.idx - b.idx)
    .slice(0, limit)
    .map((entry) => entry.item);
}
