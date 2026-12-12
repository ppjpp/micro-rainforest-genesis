/**
 * Lossless run-length decoder for compact pixel-art sprite row definitions.
 * Format: rows separated by '|'; any character followed by digits repeats that character N times.
 */
export function rle(encoded: string): string[] {
  const parts = encoded.split('|');
  const out: string[] = new Array(parts.length);
  for (let i = 0; i < parts.length; i++) {
    const s = parts[i];
    let row = '';
    for (let j = 0; j < s.length; ) {
      const ch = s[j++];
      let num = '';
      while (j < s.length && s[j] >= '0' && s[j] <= '9') {
        num += s[j++];
      }
      row += num ? ch.repeat(Number(num)) : ch;
    }
    out[i] = row;
  }
  return out;
}
