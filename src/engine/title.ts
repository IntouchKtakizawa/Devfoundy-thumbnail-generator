/**
 * Smart title engine: deterministic keyword selection, line breaking and font fitting.
 * Pure: all text measurement goes through an injected Measurer so it can be unit-tested.
 * The engine never reorders, drops or rewrites words; it only chooses sizes, breaks and emphasis.
 */
import { FONT, type FontKey } from '../brand/tokens';

export type Measurer = (text: string, font: string) => number;

const STOP = new Set(
  (
    'a an the and or but nor so yet for of to in on at by from with without into onto over under about ' +
    'is are was were be been being am do does did done has have had can could will would should may might must ' +
    'how why what when where who whom which whose that this these those it its it\'s you your yours we our us they their them ' +
    'i me my he she his her not no yes vs versus than then there here just really actually very more most less ' +
    'all any every each some such own same as if while also only even ever never ' +
    'explained explain explaining understanding understand introduction intro guide basics beginner beginners ' +
    'work works working make makes made get gets got use uses using called call calls need needs know learn learning ' +
    'part episode ep vol volume new top best'
  ).split(/\s+/),
);

/** Words that tend to be the visual subject of a tech/education title. */
const TECH = new Set(
  (
    'ai binary bug bugs code coding computer computers cpu gpu data database encryption future internet network networks neural ' +
    'quantum algorithm algorithms api apis cloud software hardware engineering engineer security hacker hackers crypto blockchain ' +
    'robot robots robotics machine intelligence logic memory ram storage chip chips silicon pixel pixels qr gps wifi server servers ' +
    'linux git github python javascript typescript rust react compiler compilers web browser browsers search engine engines ' +
    'hexadecimal compression password passwords hash hashing keyboard transistor transistors electricity signal signals cables ' +
    'ocean oceans satellite satellites universe space time light code? encryption? binary? ai? devfoundy academy course courses ' +
    'debugging debug system systems design architecture open source terminal shell recursion loops variables functions'
  ).split(/\s+/),
);

export interface Token {
  text: string;
  /** Lowercased letters/digits only, used for matching. */
  norm: string;
  index: number;
}

export function tokenize(title: string): Token[] {
  return title
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((text, index) => ({ text, norm: normWord(text), index }));
}

export function normWord(w: string): string {
  return w.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
}

function wordScore(t: Token, tokens: Token[]): number {
  const n = t.norm;
  if (!n) return -10;
  let s = 0;
  if (STOP.has(n)) s -= 6;
  s += Math.min(n.length, 12) * 0.35;
  if (TECH.has(n)) s += 3;
  if (/^\p{Lu}{2,}$/u.test(t.text.replace(/[^\p{L}]/gu, '')) && n.length <= 5) s += 2.5; // acronyms: AI, QR, API
  if (/\d/.test(n)) s += 2.5;
  const repeats = tokens.filter((o) => o.norm === n).length;
  if (repeats > 1 && !STOP.has(n)) s += 3 * (repeats - 1);
  // Noun position after a question stem ("What is X", "How X works")
  const prev = tokens[t.index - 1]?.norm;
  if (prev && ['is', 'are', 'of', 'how', 'why', 'the'].includes(prev)) s += 0.8;
  if (t.text.endsWith('?')) s += 0.6;
  // Gerunds and past-tense verbs are rarely the visual subject
  if (n.endsWith('ing') && !TECH.has(n)) s -= 1.2;
  if (n.endsWith('ed') && n.length > 4 && !TECH.has(n)) s -= 1.5;
  return s;
}

export interface KeywordPick {
  /** Token indices to emphasise. */
  indices: number[];
  /** Ranked candidate phrases (each an index list) for variations. */
  candidates: number[][];
}

/**
 * Pick the primary visual keyword(s). Adjacent strong content words form a phrase ("QR Codes",
 * "Artificial Intelligence"); repeated keywords are emphasised at every occurrence ("Why BUGS Are Called BUGS").
 */
export function pickKeywords(title: string, manual: string[] = []): KeywordPick {
  const tokens = tokenize(title);
  if (!tokens.length) return { indices: [], candidates: [] };
  if (manual.length) {
    const want = new Set(manual.map(normWord).filter(Boolean));
    const indices = tokens.filter((t) => want.has(t.norm)).map((t) => t.index);
    if (indices.length) return { indices, candidates: [indices] };
  }
  const scores = tokens.map((t) => wordScore(t, tokens));
  const order = tokens.map((t) => t.index).sort((a, b) => scores[b] - scores[a] || b - a);
  const candidates: number[][] = [];
  const seen = new Set<string>();
  const push = (idx: number[]) => {
    const key = idx.join(',');
    if (!seen.has(key) && idx.length) {
      seen.add(key);
      candidates.push(idx);
    }
  };
  for (const i of order) {
    if (scores[i] < 0 && candidates.length) break;
    const phrase = [i];
    // extend to adjacent content words (max 3 words) when the title is long enough to keep contrast
    if (tokens.length >= 3) {
      for (const dir of [-1, 1]) {
        let j = i + dir;
        while (phrase.length < 3 && tokens[j] && scores[j] > 2.6 && !STOP.has(tokens[j].norm) && !/[?.!,:;]$/.test(tokens[dir < 0 ? j : j - 1].text)) {
          if (dir < 0) phrase.unshift(j);
          else phrase.push(j);
          j += dir;
        }
      }
      // acronym + noun is one concept ("QR Codes", "CPU Cache"): never split it
      const last = phrase[phrase.length - 1];
      const next = tokens[last + 1];
      if (
        phrase.length < 3 &&
        next &&
        /^[A-Z0-9]{2,5}$/.test(tokens[last].text) &&
        !/[?.!,:;]$/.test(tokens[last].text) &&
        !STOP.has(next.norm) &&
        scores[last + 1] > 0
      )
        phrase.push(last + 1);
    }
    // never emphasise the whole title unless it is one or two words
    if (phrase.length >= tokens.length && tokens.length > 2) phrase.splice(0, phrase.length, i);
    const occurrences = tokens.filter((t) => t.norm === tokens[i].norm && phrase.length === 1).map((t) => t.index);
    push(occurrences.length > 1 ? occurrences : phrase);
    if (phrase.length > 1) push([i]);
    if (candidates.length >= 5) break;
  }
  if (!candidates.length) push([tokens[tokens.length - 1].index]);
  // last-word candidate gives a cinematic "punchline" option for variations
  push([tokens[tokens.length - 1].index]);
  return { indices: candidates[0], candidates };
}

// ---------------------------------------------------------------- layout

export interface FontSpec {
  family: string;
  weight: number;
  italic?: boolean;
}

export interface LayoutRequest {
  text: string;
  width: number;
  height: number;
  font: FontSpec;
  emphasisFont?: FontSpec;
  emphasis: number[];
  emphasisScale?: number;
  isolateEmphasis?: boolean;
  maxSize: number;
  minSize: number;
  lineHeight: number;
  tracking: number;
  uppercase?: boolean;
  maxLines?: number;
  balance?: boolean;
}

export interface LaidWord {
  text: string;
  index: number;
  emph: boolean;
  size: number;
  width: number;
  x: number;
}
export interface LaidLine {
  words: LaidWord[];
  width: number;
  /** Line box height (max word size * lineHeight). */
  height: number;
  /** Largest font size on the line, for baseline placement. */
  size: number;
}
export interface TextLayout {
  size: number;
  lines: LaidLine[];
  width: number;
  height: number;
  overflow: boolean;
}

export function resolveFamily(font: string): string {
  return (FONT as Record<string, string>)[font as FontKey] ?? font;
}

export function fontCss(spec: FontSpec, size: number): string {
  return `${spec.italic ? 'italic ' : ''}${spec.weight} ${size}px ${resolveFamily(spec.family)}`;
}

const REF = 100;
const cache = new Map<string, TextLayout>();

interface Word {
  text: string;
  index: number;
  emph: boolean;
  w100: number; // width at size 100 (before emphasis scale)
  scale: number;
}

/** Fit text into a box: largest size that fits, then balanced line breaks. */
export function layoutText(req: LayoutRequest, measure: Measurer): TextLayout {
  const key = JSON.stringify(req);
  const hit = cache.get(key);
  if (hit) return hit;

  const emphSet = new Set(req.emphasis);
  const raw = tokenize(req.text);
  const scaleE = req.emphasisScale ?? 1;
  const words: Word[] = raw.map((t) => {
    const emph = emphSet.has(t.index);
    const spec = emph && req.emphasisFont ? req.emphasisFont : req.font;
    const text = req.uppercase ? t.text.toUpperCase() : t.text;
    const w = measure(text, fontCss(spec, REF)) + req.tracking * REF * Math.max(0, [...text].length - 1);
    return { text, index: t.index, emph, w100: w, scale: emph ? scaleE : 1 };
  });
  const space100 = measure(' ', fontCss(req.font, REF)) + req.tracking * REF;

  const maxLines = Math.max(1, req.maxLines ?? 6);
  const fits = (size: number) => breakLines(words, size, space100, req, maxLines) !== null;

  let lo = req.minSize;
  let hi = Math.max(req.minSize, req.maxSize);
  let overflow = false;
  if (!fits(lo)) {
    // Emergency shrink below the template minimum rather than overflow the box.
    let s = lo;
    while (s > 8 && !fits(s)) s *= 0.9;
    lo = hi = s;
    overflow = !fits(s);
  } else {
    for (let i = 0; i < 18 && hi - lo > 0.5; i++) {
      const mid = (lo + hi) / 2;
      if (fits(mid)) lo = mid;
      else hi = mid;
    }
    if (fits(hi)) lo = hi;
  }
  const size = Math.floor(lo * 10) / 10;
  const breaks = breakLines(words, size, space100, req, maxLines) ?? forceBreak(words, size, space100, req);
  const lines = buildLines(words, breaks, size, space100, req);
  const width = Math.max(0, ...lines.map((l) => l.width));
  const height = lines.reduce((a, l) => a + l.height, 0);
  if (width > req.width + 0.5 || height > req.height + 0.5) overflow = true;
  const out: TextLayout = { size, lines, width, height, overflow };
  if (cache.size > 800) cache.clear();
  cache.set(key, out);
  return out;
}

function wordWidth(w: Word, size: number) {
  return (w.w100 * size * w.scale) / REF;
}

/**
 * Optimal line breaking (dynamic programming over break points). Cost = squared slack, with a widow
 * penalty and hard constraints: every line fits the width, total height fits, emphasis isolation respected.
 * Returns line start indices or null when no layout fits.
 */
function breakLines(words: Word[], size: number, space100: number, req: LayoutRequest, maxLines: number): number[] | null {
  const n = words.length;
  if (!n) return [];
  const W = req.width;
  const space = (space100 * size) / REF;
  const lineW = (i: number, j: number) => {
    let w = 0;
    for (let k = i; k < j; k++) w += wordWidth(words[k], size) + (k > i ? space : 0);
    return w;
  };
  const lineH = (i: number, j: number) => {
    let m = 0;
    for (let k = i; k < j; k++) m = Math.max(m, words[k].scale);
    return size * m * req.lineHeight;
  };
  const allowed = (i: number, j: number) => {
    if (!req.isolateEmphasis) return true;
    // a line is either all emphasis or no emphasis
    const e = words[i].emph;
    for (let k = i; k < j; k++) if (words[k].emph !== e) return false;
    return true;
  };
  // dp[j][l] = min cost to lay out words[0..j) using l lines
  const INF = Number.POSITIVE_INFINITY;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(maxLines + 1).fill(INF));
  const hgt: number[][] = Array.from({ length: n + 1 }, () => new Array(maxLines + 1).fill(0));
  const prev: number[][] = Array.from({ length: n + 1 }, () => new Array(maxLines + 1).fill(-1));
  dp[0][0] = 0;
  for (let j = 1; j <= n; j++) {
    for (let i = j - 1; i >= 0; i--) {
      const w = lineW(i, j);
      if (w > W) break;
      if (!allowed(i, j)) continue;
      const h = lineH(i, j);
      const slack = (W - w) / W;
      let cost = req.balance === false ? slack * slack * 0.3 : slack * slack;
      // widow: single short word on the final line
      if (j === n && j - i === 1 && n > 2 && !words[i].emph) cost += 0.35;
      // don't strand a stop word at the end of a line
      if (j < n && STOP.has(normWord(words[j - 1].text)) && words[j - 1].text.length <= 3) cost += 0.08;
      for (let l = 1; l <= maxLines; l++) {
        if (dp[i][l - 1] === INF) continue;
        const c = dp[i][l - 1] + cost + 0.02; // small per-line cost prefers fewer lines
        const th = hgt[i][l - 1] + h;
        if (th > req.height + 0.01) continue;
        if (c < dp[j][l]) {
          dp[j][l] = c;
          hgt[j][l] = th;
          prev[j][l] = i;
        }
      }
    }
  }
  let best = -1;
  for (let l = 1; l <= maxLines; l++) if (dp[n][l] < INF && (best < 0 || dp[n][l] < dp[n][best])) best = l;
  if (best < 0) return null;
  const starts: number[] = [];
  let j = n;
  let l = best;
  while (j > 0) {
    const i = prev[j][l];
    starts.unshift(i);
    j = i;
    l--;
  }
  return starts;
}

/** Fallback when nothing fits: greedy wrap so text still stays inside the box horizontally where possible. */
function forceBreak(words: Word[], size: number, space100: number, req: LayoutRequest): number[] {
  const starts = [0];
  let w = 0;
  const space = (space100 * size) / REF;
  words.forEach((wd, k) => {
    const ww = wordWidth(wd, size);
    if (k > 0 && w + space + ww > req.width) {
      starts.push(k);
      w = ww;
    } else w += (k > 0 ? space : 0) + ww;
  });
  return starts;
}

function buildLines(words: Word[], starts: number[], size: number, space100: number, req: LayoutRequest): LaidLine[] {
  const space = (space100 * size) / REF;
  const lines: LaidLine[] = [];
  for (let s = 0; s < starts.length; s++) {
    const a = starts[s];
    const b = s + 1 < starts.length ? starts[s + 1] : words.length;
    let x = 0;
    let maxScale = 0;
    const lw: LaidWord[] = [];
    for (let k = a; k < b; k++) {
      const wd = words[k];
      const width = wordWidth(wd, size);
      lw.push({ text: wd.text, index: wd.index, emph: wd.emph, size: size * wd.scale, width, x });
      x += width + space;
      maxScale = Math.max(maxScale, wd.scale);
    }
    lines.push({ words: lw, width: Math.max(0, x - space), height: size * maxScale * req.lineHeight, size: size * maxScale });
  }
  return lines;
}

export function clearLayoutCache() {
  cache.clear();
}

// ---------------------------------------------------------------- geometry helpers

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export function intersects(a: Box, b: Box, pad = 0): boolean {
  return a.x < b.x + b.w + pad && a.x + a.w + pad > b.x && a.y < b.y + b.h + pad && a.y + a.h + pad > b.y;
}
export function insideBox(inner: Box, outer: Box, tol = 0.5): boolean {
  return inner.x >= outer.x - tol && inner.y >= outer.y - tol && inner.x + inner.w <= outer.x + outer.w + tol && inner.y + inner.h <= outer.y + outer.h + tol;
}
