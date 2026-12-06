// Today's News in One Image — Monday 7 December 2026
// A deterministic, dependency-free TypeScript program that draws a
// newspaper-style front page (1024x1024 PNG) to /output/entry.png.
// No network access at run time: every story is hard-coded from research.
// Run: node main.ts   (Node 22+)

import * as fs from "node:fs";
import * as path from "node:path";
import { deflateSync } from "node:zlib";

export const W = 1024;
export const H = 1024;

// ---------------------------------------------------------------- font --
// 5x7 bitmap font. Each glyph is 7 rows of 5 bits ("1" = ink).
const FONT: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  a: ["00000", "00000", "01110", "00001", "01111", "10001", "01111"],
  b: ["10000", "10000", "11110", "10001", "10001", "10001", "11110"],
  c: ["00000", "00000", "01110", "10000", "10000", "10001", "01110"],
  d: ["00001", "00001", "01111", "10001", "10001", "10001", "01111"],
  e: ["00000", "00000", "01110", "10001", "11111", "10000", "01110"],
  f: ["00110", "01001", "01000", "11110", "01000", "01000", "01000"],
  g: ["00000", "01111", "10001", "10001", "01111", "00001", "01110"],
  h: ["10000", "10000", "11110", "10001", "10001", "10001", "10001"],
  i: ["00100", "00000", "01100", "00100", "00100", "00100", "01110"],
  j: ["00010", "00000", "00110", "00010", "00010", "00010", "10010", "01100"],
  k: ["10000", "10000", "10010", "10100", "11000", "10100", "10010"],
  l: ["01100", "00100", "00100", "00100", "00100", "00100", "01110"],
  m: ["00000", "00000", "11010", "10101", "10101", "10101", "10101"],
  n: ["00000", "00000", "11110", "10001", "10001", "10001", "10001"],
  o: ["00000", "00000", "01110", "10001", "10001", "10001", "01110"],
  p: ["00000", "00000", "11110", "10001", "10001", "11110", "10000", "10000"],
  q: ["00000", "00000", "01111", "10001", "10001", "01111", "00001", "00001"],
  r: ["00000", "00000", "10110", "11001", "10000", "10000", "10000"],
  s: ["00000", "00000", "01111", "10000", "01110", "00001", "11110"],
  t: ["01000", "01000", "11100", "01000", "01000", "01001", "00110"],
  u: ["00000", "00000", "10001", "10001", "10001", "10011", "01101"],
  v: ["00000", "00000", "10001", "10001", "10001", "01010", "00100"],
  w: ["00000", "00000", "10001", "10101", "10101", "10101", "01010"],
  x: ["00000", "00000", "10001", "01010", "00100", "01010", "10001"],
  y: ["00000", "00000", "10001", "10001", "01111", "00001", "01110"],
  z: ["00000", "00000", "11111", "00010", "00100", "01000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00010", "00100", "00000", "00100"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  '"': ["01010", "01010", "00000", "00000", "00000", "00000", "00000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "–": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "—": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "+": ["00000", "00100", "00100", "01110", "00100", "00100", "00000"],
  "=": ["00000", "00000", "01110", "00000", "01110", "00000", "00000"],
  $: ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "#": ["01010", "01010", "11111", "01010", "11111", "01010", "01010"],
  "*": ["00000", "10101", "01110", "10101", "00000", "00000", "00000"],
  "@": ["01110", "10001", "10111", "10101", "10110", "10000", "01110"],
  _: ["00000", "00000", "00000", "00000", "00000", "00000", "11111"],
  "[": ["01110", "01000", "01000", "01000", "01000", "01000", "01110"],
  "]": ["01110", "00010", "00010", "00010", "00010", "00010", "01110"],
  "<": ["00010", "00100", "01000", "10000", "01000", "00100", "00010"],
  ">": ["01000", "00100", "00010", "00001", "00010", "00100", "01000"],
  "^": ["00100", "01010", "10001", "00000", "00000", "00000", "00000"],
  "~": ["00000", "00000", "01001", "10110", "00000", "00000", "00000"],
  "\\": ["10000", "01000", "01000", "00100", "00010", "00010", "00001"],
  "|": ["00100", "00100", "00100", "00100", "00100", "00100", "00100"],
  "•": ["00000", "00000", "01100", "01100", "00000", "00000", "00000"],
  "°": ["01100", "10010", "10010", "01100", "00000", "00000", "00000"],
  "’": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  "“": ["01010", "01010", "00000", "00000", "00000", "00000", "00000"],
  "”": ["01010", "01010", "00000", "00000", "00000", "00000", "00000"],
  "…": ["00000", "00000", "00000", "00000", "00000", "10101", "10101"],
};

// glyph lookup: unknown char -> blank; 8-row glyphs (j, p, q) are trimmed to 7.
function glyph(ch: string): string[] {
  const g = FONT[ch];
  if (!g) return FONT[" "];
  return g.length > 7 ? g.slice(0, 7) : g;
}

export function textWidthPx(text: string, scale: number): number {
  let w = 0;
  for (const ch of text) w += 6 * scale;
  return w - scale;
}

// ------------------------------------------------------------- canvas --
type RGB = [number, number, number];

export class Canvas {
  data: Uint8Array;
  w: number;
  h: number;
  constructor(w: number, h: number, bg: RGB) {
    this.w = w;
    this.h = h;
    this.data = new Uint8Array(w * h * 3);
    this.fillRect(0, 0, w, h, bg);
  }
  set(x: number, y: number, c: RGB): void {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 3;
    this.data[i] = c[0];
    this.data[i + 1] = c[1];
    this.data[i + 2] = c[2];
  }
  fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
    const x0 = Math.max(0, Math.floor(x));
    const y0 = Math.max(0, Math.floor(y));
    const x1 = Math.min(this.w, Math.ceil(x + w));
    const y1 = Math.min(this.h, Math.ceil(y + h));
    for (let yy = y0; yy < y1; yy++) {
      for (let xx = x0; xx < x1; xx++) this.set(xx, yy, c);
    }
  }
  hline(x: number, y: number, w: number, c: RGB, t = 1): void {
    this.fillRect(x, y, w, t, c);
  }
  vline(x: number, y: number, h: number, c: RGB, t = 1): void {
    this.fillRect(x, y, t, h, c);
  }
  // Bresenham line
  line(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    let x = x0;
    let y = y0;
    for (;;) {
      this.set(x, y, c);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y += sy;
      }
    }
  }
  circle(cx: number, cy: number, r: number, c: RGB): void {
    for (let y = -r; y <= r; y++) {
      for (let x = -r; x <= r; x++) {
        if (x * x + y * y <= r * r) this.set(cx + x, cy + y, c);
      }
    }
  }
  ring(cx: number, cy: number, r: number, c: RGB, t = 2): void {
    for (let a = 0; a < 360; a += 1) {
      const rad = (a * Math.PI) / 180;
      for (let k = 0; k < t; k++) {
        this.set(
          Math.round(cx + (r - k) * Math.cos(rad)),
          Math.round(cy + (r - k) * Math.sin(rad)),
          c,
        );
      }
    }
  }
  triangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
    const minX = Math.min(x0, x1, x2);
    const maxX = Math.max(x0, x1, x2);
    const minY = Math.min(y0, y1, y2);
    const maxY = Math.max(y0, y1, y2);
    const d = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0);
    if (d === 0) return;
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const s =
          ((x - x0) * (y2 - y0) - (y - y0) * (x2 - x0)) / d;
        const t =
          ((x1 - x0) * (y - y0) - (y1 - y0) * (x - x0)) / d;
        if (s >= 0 && t >= 0 && s + t <= 1) this.set(x, y, c);
      }
    }
  }
  drawChar(x: number, y: number, ch: string, scale: number, c: RGB): void {
    const g = glyph(ch);
    for (let r = 0; r < 7; r++) {
      for (let col = 0; col < 5; col++) {
        if (g[r][col] === "1") {
          this.fillRect(x + col * scale, y + r * scale, scale, scale, c);
        }
      }
    }
  }
  drawText(x: number, y: number, text: string, scale: number, c: RGB): void {
    let cx = x;
    for (const ch of text) {
      this.drawChar(cx, y, ch, scale, c);
      cx += 6 * scale;
    }
  }
  drawTextCentered(cx: number, y: number, text: string, scale: number, c: RGB): void {
    this.drawText(cx - Math.floor(textWidthPx(text, scale) / 2), y, text, scale, c);
  }
}

// Word-wrap plain text to a pixel width; returns lines.
export function wrapText(text: string, maxWidth: number, scale: number): string[] {
  const words = text.split(/\s+/).filter((w) => w.length > 0);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const trial = cur ? cur + " " + w : w;
    if (textWidthPx(trial, scale) <= maxWidth || cur === "") {
      cur = trial;
    } else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

// Draw wrapped paragraph; returns y just below the last line.
export function drawPara(
  cv: Canvas,
  x: number,
  y: number,
  text: string,
  scale: number,
  c: RGB,
  maxWidth: number,
  lineGap = 4,
): number {
  const lines = wrapText(text, maxWidth, scale);
  const lh = 7 * scale + lineGap;
  for (let i = 0; i < lines.length; i++) {
    cv.drawText(x, y + i * lh, lines[i], scale, c);
  }
  return y + lines.length * lh;
}

// ------------------------------------------------------------ PNG out --
const CRC_TABLE: Uint32Array = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}

export function encodePNG(cv: Canvas): Buffer {
  const { w, h } = cv;
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  // Filter 0 (None) per scanline: flat colours compress well.
  const raw = Buffer.alloc(h * (1 + w * 3));
  for (let y = 0; y < h; y++) {
    raw[y * (1 + w * 3)] = 0;
    raw.set(cv.data.subarray(y * w * 3, (y + 1) * w * 3), y * (1 + w * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([
    sig,
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

export function writePNG(cv: Canvas, outPath: string): number {
  const buf = encodePNG(cv);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, buf);
  return buf.length;
}

// ------------------------------------------------------------ palette --
const PAPER: RGB = [247, 242, 231];
const INK: RGB = [26, 26, 26];
const RED: RGB = [163, 22, 33];
const NAVY: RGB = [31, 56, 100];
const TEAL: RGB = [14, 107, 107];
const GOLD: RGB = [176, 124, 12];
const GREY: RGB = [110, 108, 100];
const LIGHT: RGB = [232, 226, 210];
const WHITE: RGB = [255, 255, 255];
const DUSK1: RGB = [232, 148, 88];
const DUSK2: RGB = [214, 110, 74];
const DUSK3: RGB = [94, 74, 92];
const SKY: RGB = [126, 178, 214];
const SEA: RGB = [38, 98, 140];

// ------------------------------------------------------------ stories --
// Researched from live news on 7 Dec 2026 (UTC). Every story below is
// dated 7 December 2026 unless it is inside the labelled BACKGROUND strip.
interface Story {
  kicker: string;
  headline: string;
  body: string;
  source: string;
  art: "gaza" | "mi6" | "srilanka" | "mh370" | "visa" | "shark";
}

const LEAD: Story = {
  kicker: "LEAD STORY  •  MIDDLE EAST",
  headline: "ISRAEL SAYS IT TARGETED TOP HAMAS MILITANT IN GAZA STRIKE",
  body: "Israel said on Monday it had targeted a senior Hamas militant in a strike in Gaza, as the fragile ceasefire faced fresh strain. The military said the militant was accused of planning attacks.",
  source: "SOURCE: REUTERS  —  7 DECEMBER 2026",
  art: "gaza",
};

const CARDS: Story[] = [
  {
    kicker: "BRITAIN",
    headline: "MI6 CHIEF WARNS OF AI PERIL",
    body: "Britain's MI6 chief warned AI is reshaping spying, and said war with Russia is not 'inexorable'.",
    source: "REUTERS — 7 DEC 2026",
    art: "mi6",
  },
  {
    kicker: "SOUTH ASIA",
    headline: "SRI LANKA ARRESTS 120 IN SCAM CRACKDOWN",
    body: "Police arrested 120 people in raids on Chinese-backed scam centres.",
    source: "REUTERS — 7 DEC 2026",
    art: "srilanka",
  },
  {
    kicker: "AVIATION",
    headline: "SEARCH FOR MH370 RESUMES",
    body: "The search for missing flight MH370 has resumed, families of passengers said.",
    source: "REUTERS — 7 DEC 2026",
    art: "mh370",
  },
  {
    kicker: "UNITED STATES",
    headline: "US LAUNCHES H-1B VISA AUDIT",
    body: "The US launched an audit of H-1B visa and PERM labour schemes to weed out fraud.",
    source: "REUTERS — 7 DEC 2026",
    art: "visa",
  },
];

const WIDE = {
  kicker: "AUSTRALIA",
  headline: "SURFER KILLED IN SHARK ATTACK",
  body: "A surfer died in a suspected shark attack off New South Wales.",
  source: "REUTERS — 7 DEC 2026",
};

// -------------------------------------------------------- illustrations --
function drawArt(cv: Canvas, x: number, y: number, w: number, h: number, kind: Story["art"]): void {
  if (kind === "gaza") {
    // Dusk sky over a skyline, with smoke rising.
    const bands = [DUSK1, DUSK2, DUSK3];
    for (let i = 0; i < 3; i++) {
      cv.fillRect(x, y + Math.floor((h * i) / 3), w, Math.ceil(h / 3), bands[i]);
    }
    cv.circle(x + Math.floor(w * 0.72), y + Math.floor(h * 0.26), 26, [250, 214, 140]);
    // Smoke columns
    cv.fillRect(x + 40, y + 30, 16, 120, [120, 116, 112]);
    cv.fillRect(x + 62, y + 18, 12, 132, [140, 136, 132]);
    cv.fillRect(x + w - 90, y + 44, 14, 106, [120, 116, 112]);
    // Skyline
    const base = y + h - 46;
    const blds = [0.05, 0.2, 0.34, 0.5, 0.64, 0.78, 0.9];
    const hs = [96, 130, 84, 150, 108, 140, 92];
    for (let i = 0; i < blds.length; i++) {
      const bx = x + Math.floor(w * blds[i]);
      const bw = Math.floor(w * 0.11);
      cv.fillRect(bx, base - hs[i] + 46, bw, hs[i], INK);
      // lit windows
      for (let wy = base - hs[i] + 56; wy < base + 30; wy += 18) {
        for (let wx = bx + 5; wx < bx + bw - 5; wx += 12) {
          if (((wx + wy) / 6) % 2 === 0) cv.fillRect(wx, wy, 4, 6, [250, 214, 140]);
        }
      }
    }
    cv.fillRect(x, y + h - 46, w, 46, [40, 36, 34]);
    cv.hline(x, y + h - 46, w, GOLD, 3);
  } else if (kind === "mi6") {
    cv.fillRect(x, y, w, h, NAVY);
    // circuit nodes and traces
    const pts: Array<[number, number]> = [
      [0.2, 0.25], [0.5, 0.18], [0.8, 0.3], [0.32, 0.55], [0.62, 0.5],
      [0.18, 0.78], [0.5, 0.72], [0.82, 0.8],
    ];
    for (let i = 0; i < pts.length - 1; i++) {
      cv.line(
        x + Math.floor(w * pts[i][0]), y + Math.floor(h * pts[i][1]),
        x + Math.floor(w * pts[i + 1][0]), y + Math.floor(h * pts[i + 1][1]),
        [90, 140, 190],
      );
    }
    for (const [px, py] of pts) {
      cv.circle(x + Math.floor(w * px), y + Math.floor(h * py), 5, [250, 214, 140]);
    }
    // eye
    const ex = x + Math.floor(w * 0.5);
    const ey = y + Math.floor(h * 0.48);
    cv.triangle(ex - 46, ey, ex, ey - 20, ex + 46, ey, WHITE);
    cv.triangle(ex - 46, ey, ex, ey + 20, ex + 46, ey, WHITE);
    cv.circle(ex, ey, 13, INK);
    cv.circle(ex, ey, 5, [250, 214, 140]);
  } else if (kind === "srilanka") {
    cv.fillRect(x, y, w, h, [214, 196, 160]);
    // office block
    cv.fillRect(x + 22, y + 26, w - 44, h - 26, [120, 110, 96]);
    for (let wy = y + 40; wy < y + h - 14; wy += 20) {
      for (let wx = x + 30; wx < x + w - 30; wx += 20) {
        cv.fillRect(wx, wy, 10, 12, [250, 214, 140]);
      }
    }
    // bars across the block
    for (let i = 0; i < 5; i++) {
      cv.vline(x + 26 + i * Math.floor((w - 52) / 4), y + 26, h - 26, INK, 4);
    }
    cv.fillRect(x, y + h - 22, w, 22, RED);
    cv.drawText(x + 8, y + h - 18, "120 HELD", 1, WHITE);
  } else if (kind === "mh370") {
    cv.fillRect(x, y, w, h, SKY);
    cv.circle(x + Math.floor(w * 0.78), y + 22, 16, [250, 236, 180]);
    // sea
    cv.fillRect(x, y + Math.floor(h * 0.62), w, h - Math.floor(h * 0.62), SEA);
    for (let i = 0; i < 4; i++) {
      cv.hline(x + 8 + i * 6, y + Math.floor(h * 0.68) + i * 12, w - 30, [160, 205, 235], 3);
    }
    // plane silhouette
    const px = x + Math.floor(w * 0.3);
    const py = y + Math.floor(h * 0.32);
    cv.fillRect(px, py, 66, 8, INK);
    cv.triangle(px + 66, py, px + 84, py + 4, px + 66, py + 8, INK);
    cv.triangle(px + 22, py + 4, px + 40, py + 26, px + 46, py + 4, INK);
    cv.triangle(px + 22, py + 4, px + 40, py - 18, px + 46, py + 4, INK);
    // dotted search path
    for (let i = 0; i < 8; i++) {
      cv.circle(x + 14 + i * 14, y + Math.floor(h * 0.52) + (i % 2) * 6, 3, RED);
    }
  } else if (kind === "visa") {
    cv.fillRect(x, y, w, h, LIGHT);
    // document
    cv.fillRect(x + 22, y + 18, w - 56, h - 36, WHITE);
    cv.fillRect(x + 22, y + 18, w - 56, 16, NAVY);
    for (let i = 0; i < 5; i++) {
      cv.hline(x + 30, y + 48 + i * 16, w - 72, [180, 176, 168], 4);
    }
    // magnifier
    const mx = x + Math.floor(w * 0.68);
    const my = y + Math.floor(h * 0.62);
    cv.ring(mx, my, 26, RED, 5);
    cv.line(mx + 18, my + 18, mx + 36, my + 36, RED);
    cv.line(mx + 18, my + 18, mx + 36, my + 36, RED);
    // check mark inside the lens
    cv.line(mx - 12, my, mx - 3, my + 9, TEAL);
    cv.line(mx - 3, my + 9, mx + 14, my - 10, TEAL);
  } else {
    // shark: waves and a fin
    cv.fillRect(x, y, w, h, SKY);
    cv.fillRect(x, y + Math.floor(h * 0.55), w, h - Math.floor(h * 0.55), SEA);
    for (let i = 0; i < 3; i++) {
      cv.hline(x + 6, y + Math.floor(h * 0.62) + i * 14, w - 12, [160, 205, 235], 3);
    }
    const fx = x + Math.floor(w * 0.5);
    const fy = y + Math.floor(h * 0.55);
    cv.triangle(fx - 26, fy + 4, fx, fy - 34, fx + 22, fy + 4, INK);
    cv.circle(x + Math.floor(w * 0.2), y + 20, 12, [250, 236, 180]);
  }
}

// ------------------------------------------------------------ layout --
function rule(cv: Canvas, y: number, t = 2): void {
  cv.hline(24, y, W - 48, INK, t);
}

export function render(): Canvas {
  const cv = new Canvas(W, H, PAPER);
  // Outer double border
  cv.fillRect(8, 8, W - 16, 3, INK);
  cv.fillRect(8, H - 11, W - 16, 3, INK);
  cv.fillRect(8, 8, 3, H - 16, INK);
  cv.fillRect(W - 11, 8, 3, H - 16, INK);

  // ---- Masthead
  cv.drawTextCentered(512, 20, "THE WORLD TODAY", 6, INK);
  cv.drawTextCentered(512, 66, "WORLD NEWS IN ONE PAGE", 2, RED);
  cv.drawTextCentered(
    512, 88,
    "MONDAY 7 DECEMBER 2026  •  ALL THE NEWS THAT FITS ON ONE PAGE",
    2, INK,
  );
  cv.hline(24, 108, W - 48, INK, 4);
  cv.hline(24, 114, W - 48, INK, 1);

  // ---- Lead story
  const leadX = 24;
  const leadY = 126;
  const leadTextW = 596;
  const artX = 644;
  const artW = 356;
  const artH = 230;
  cv.drawText(leadX, leadY, LEAD.kicker, 2, RED);
  let y = drawPara(cv, leadX, leadY + 26, LEAD.headline, 4, INK, leadTextW, 6);
  y = drawPara(cv, leadX, y + 10, LEAD.body, 2, INK, leadTextW, 5);
  cv.drawText(leadX, y + 8, LEAD.source, 2, GREY);
  drawArt(cv, artX, leadY + 4, artW, artH, LEAD.art);
  cv.fillRect(artX, leadY + 4 + artH, artW, 3, INK);
  cv.drawText(artX, leadY + 4 + artH + 8, "GAZA AT DUSK  •  ILLUSTRATION", 1, GREY);

  rule(cv, 396, 3);
  cv.drawText(24, 408, "MORE FROM TODAY", 2, RED);
  cv.hline(24, 430, W - 48, INK, 1);

  // ---- 2x2 card grid
  const gridY = 442;
  const cardW = 478;
  const cardH = 197;
  const gapX = 20;
  const gapY = 14;
  for (let i = 0; i < 4; i++) {
    const s = CARDS[i];
    const cx = 24 + (i % 2) * (cardW + gapX);
    const cy = gridY + Math.floor(i / 2) * (cardH + gapY);
    cv.fillRect(cx, cy, cardW, cardH, WHITE);
    cv.fillRect(cx, cy, cardW, 2, INK);
    cv.fillRect(cx, cy + cardH - 2, cardW, 2, INK);
    cv.fillRect(cx, cy, 2, cardH, INK);
    cv.fillRect(cx + cardW - 2, cy, 2, cardH, INK);
    const iw = 132;
    drawArt(cv, cx + 10, cy + 10, iw, cardH - 20, s.art);
    const tx = cx + 10 + iw + 12;
    const tw = cardW - 10 - iw - 12 - 10;
    cv.drawText(tx, cy + 12, s.kicker, 2, RED);
    let ty = drawPara(cv, tx, cy + 34, s.headline, 3, INK, tw, 4);
    ty = drawPara(cv, tx, ty + 6, s.body, 2, INK, tw, 4);
    cv.drawText(tx, cy + cardH - 22, s.source, 2, GREY);
  }

  // ---- Wide card: shark
  const wy = gridY + 2 * cardH + gapY + 12; // 442+394+14+12 = 862
  cv.fillRect(24, wy, W - 48, 74, WHITE);
  cv.fillRect(24, wy, W - 48, 2, INK);
  cv.fillRect(24, wy + 72, W - 48, 2, INK);
  cv.fillRect(24, wy, 2, 74, INK);
  cv.fillRect(W - 26, wy, 2, 74, INK);
  drawArt(cv, 34, wy + 8, 96, 58, "shark");
  cv.drawText(146, wy + 8, WIDE.kicker, 2, RED);
  cv.drawText(700, wy + 8, WIDE.source, 2, GREY);
  cv.drawText(146, wy + 30, WIDE.headline, 3, INK);
  cv.drawText(146, wy + 54, WIDE.body, 2, INK);

  // ---- Background strip (older stories, clearly labelled)
  const by = wy + 74 + 10; // 946
  cv.fillRect(24, by, W - 48, 40, LIGHT);
  cv.fillRect(24, by, W - 48, 2, GOLD);
  cv.fillRect(24, by + 38, W - 48, 2, GOLD);
  cv.drawText(36, by + 6, "BACKGROUND — NOT TODAY'S NEWS:", 2, GOLD);
  cv.drawText(
    36, by + 22,
    "SCHUMER WON'T SEEK RE-ELECTION (6 DEC) • F-16 DOWNED, PILOT RESCUED (4 DEC)",
    2, INK,
  );

  // ---- Footer
  cv.drawTextCentered(
    512, by + 48,
    "ALL STORIES DATED 7 DECEMBER 2026 UNLESS MARKED BACKGROUND  •  SOURCES: REUTERS",
    2, GREY,
  );

  return cv;
}

function main(): void {
  const out = process.env.OUTPUT_PATH ?? "/output/entry.png";
  const cv = render();
  const bytes = writePNG(cv, out);
  console.log(`wrote ${out} (${W}x${H}, ${bytes} bytes)`);
}

main();
