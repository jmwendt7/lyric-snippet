export function parseLrc(lrc) {
  const lines = [];
  for (const raw of lrc.split("\n")) {
    const m = raw.match(/^\[(\d+):(\d+(?:\.\d+)?)\]\s*(.*)$/);
    if (m && m[3]) lines.push({ time: Number(m[1]) * 60 + Number(m[2]), text: m[3] });
  }
  return lines;
}

const tokens = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, "").split(/\s+/).filter(Boolean);

// Prefer an exact phrase, then the line with the most overlap (at least 50%).
export function bestLine(lines, query) {
  const queryWords = tokens(query);
  const q = new Set(queryWords);
  if (!q.size) return null;
  const words = lines.flatMap((line, index) => tokens(line.text).map((word) => ({ word, index })));
  const exact = words.findIndex((word, i) => queryWords.every((q, j) => words[i + j]?.word === q));
  if (exact >= 0) return { ...lines[words[exact].index], score: 1 };
  let best = null;
  for (const line of lines) {
    const lt = new Set(tokens(line.text));
    let common = 0;
    for (const t of q) if (lt.has(t)) common++;
    const score = common / q.size;
    if (!best || score > best.score) best = { ...line, score };
  }
  return best && best.score >= 0.5 ? best : null;
}

// Estimate word timing by spreading each line's words across its timestamp interval.
export function estimateClip(lines, index, query, duration) {
  const line = lines[index];
  if (!line) return null;

  const lineEnd = (i) => {
    const start = lines[i].time;
    const next = lines[i + 1]?.time;
    if (Number.isFinite(next) && next > start) return next;
    return Number.isFinite(duration) && duration > start
      ? Math.min(duration, start + 15)
      : start + 15;
  };

  const words = lines.flatMap((l, i) => {
    const parts = tokens(l.text);
    const length = lineEnd(i) - l.time;
    return parts.map((word, j) => ({
      word,
      line: i,
      start: l.time + length * j / parts.length,
      end: l.time + length * (j + 1) / parts.length,
    }));
  });
  const queryWords = tokens(query);
  const first = queryWords.length ? words.findIndex((word, i) =>
    word.line === index &&
    queryWords.every((q, j) => words[i + j]?.word === q)
  ) : -1;
  const start = first < 0 ? line.time : words[first].start;
  const end = first < 0 ? lineEnd(index) : words[first + queryWords.length - 1].end;
  return { start: Math.max(0, start - 0.5), end: end + 0.5, matched: first >= 0 };
}

export function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}
