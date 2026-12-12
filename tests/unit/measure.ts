/**
 * Approximate glyph-width model (em fractions) close to a bold grotesk. Slightly generous so that a layout
 * passing here also fits in real fonts, which are generally narrower.
 */
const NARROW = new Set([...'iljtfrI.,:;!|\'"']);
const WIDE = new Set([...'mwMW@%']);

export function approxMeasure(text: string, font: string): number {
  const size = Number(/([\d.]+)px/.exec(font)?.[1] ?? 16);
  let em = 0;
  for (const ch of text) {
    if (ch === ' ') em += 0.28;
    else if (NARROW.has(ch)) em += 0.3;
    else if (WIDE.has(ch)) em += 0.9;
    else if (ch >= 'A' && ch <= 'Z') em += 0.7;
    else if (ch >= '0' && ch <= '9') em += 0.6;
    else em += 0.58;
  }
  return em * size;
}
