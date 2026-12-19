import { findItem, menu, type Grind, type Temp } from "../../content/menu.ts";
import type { AddLine, Lang } from "./types.ts";

/** Lowercase, no accents, punctuation turned into spaces, single spaces. */
export function normalize(text: string): string {
  return ` ${text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()} `;
}

const ID_WORDS = /\b(apa|ada|aja|saja|yang|yg|gak|ga|nggak|enggak|tidak|mau|pengen|pingin|dong|deh|kak|min|kah|berapa|gimana|bisa|buka|tutup|jam|kopi|pesan|pesen|tolong|boleh|makasih|terima|kasih|halo|hai|selamat|dimana|mana|sama|dan|atau|untuk|buat|lagi|banget|enak|minum|makan|sih|nih|kok|ya|iya|satu|dua|tiga|pakai|pake|panas|dingin)\b/g;
const EN_WORDS = /\b(what|which|is|are|do|does|you|your|have|has|the|a|an|and|or|for|please|want|would|like|can|could|open|close|closed|hours|where|how|much|price|order|get|me|i|im|recommend|something|any|thanks|thank|hello|hi|hey|drink|food|some|any|there|we|my)\b/g;

/** "id", "en", or undefined when the message is too short to tell (a menu name, "ok"). */
export function detectLang(text: string): Lang | undefined {
  const plain = normalize(text);
  const id = plain.match(ID_WORDS)?.length ?? 0;
  const en = plain.match(EN_WORDS)?.length ?? 0;
  if (id === en) return undefined;
  return id > en ? "id" : "en";
}

/* ---------- menu names ---------- */

/**
 * Ways guests write each item. Longer phrases are matched first, so "es kopi pandan"
 * wins over "pandan" and "croissant pandan" over "croissant".
 */
const ALIASES: Record<string, string[]> = {
  "kopi-susu-sela": ["kopi susu sela", "kopi susu", "kopsu", "es kopi susu", "iced coffee latte", "palm sugar latte", "gula aren", "white coffee"],
  "es-kopi-pandan": ["es kopi pandan", "kopi pandan", "pandan coffee", "pandan latte", "pandan"],
  "kopi-rempah": ["kopi rempah", "rempah", "spiced latte", "spice latte", "spiced coffee"],
  cappuccino: ["cappuccino", "cappucino", "capucino", "capuccino", "kapucino", "kapuchino", "cappu", "capp"],
  "flat-white": ["flat white", "flatwhite"],
  americano: ["americano", "amerikano", "long black", "black coffee", "kopi hitam"],
  "espresso-tonic": ["espresso tonic", "kopi tonic", "tonic"],
  "gayo-wine": ["gayo wine", "gayo"],
  kintamani: ["kintamani natural", "kintamani"],
  toraja: ["toraja sapan", "toraja"],
  flores: ["flores bajawa", "flores", "bajawa"],
  "wedang-uwuh": ["wedang uwuh", "wedang", "uwuh"],
  "cokelat-sela": ["cokelat sela", "cokelat", "coklat", "chocolate", "choco", "hot chocolate"],
  "matcha-latte": ["matcha latte", "matcha", "green tea"],
  "teh-rosella": ["teh rosella madu", "teh rosella", "rosella", "roselle", "hibiscus"],
  "nasi-goreng-kampung": ["nasi goreng kampung", "nasi goreng", "nasgor", "fried rice"],
  "mie-godog": ["mie godog jawa", "mie godog", "mi godog", "bakmi godog", "mie", "noodle", "noodles", "noodle soup"],
  "sourdough-telur": ["sourdough telur orak arik", "sourdough telur", "sourdough", "scrambled egg", "scrambled eggs", "orak arik"],
  "roti-bakar-srikaya": ["roti bakar srikaya", "roti bakar", "srikaya", "kaya toast", "toast"],
  "croissant-pandan": ["croissant pandan", "pandan croissant"],
  "butter-croissant": ["butter croissant", "croissant", "croisant", "kroisan"],
  "banana-bread": ["banana bread gula aren", "banana bread", "bolu pisang", "roti pisang"],
  "kue-lumpur": ["kue lumpur kentang", "kue lumpur", "lumpur"],
  "beans-house": ["house blend sela", "house blend", "biji house blend"],
  "beans-gayo": ["biji gayo", "beans gayo", "gayo beans", "gayo 200"],
  "beans-kintamani": ["biji kintamani", "beans kintamani", "kintamani beans", "kintamani 200"],
};

type Span = { start: number; end: number; id: string };

const aliasList = Object.entries(ALIASES)
  .flatMap(([id, names]) => names.map((name) => ({ id, name: ` ${normalize(name).trim()} ` })))
  .concat(menu.map((item) => ({ id: item.id, name: ` ${normalize(item.name).trim()} ` })))
  // English plurals: "two flat whites", "croissants".
  .flatMap((alias) => [alias, { id: alias.id, name: alias.name.replace(/ $/, "s ") }])
  .sort((a, b) => b.name.length - a.name.length);

const BEAN_WORDS = /\b(biji|beans?|bean|200 ?g|200 gram|gram|bubuk|giling|grind|oleh oleh|bawa pulang|take home)\b/;

/** Menu items named in a text, in reading order, each with where it was found. */
export function findSpans(text: string): Span[] {
  const plain = normalize(text);
  const spans: Span[] = [];
  for (const alias of aliasList) {
    for (let at = plain.indexOf(alias.name); at >= 0; at = plain.indexOf(alias.name, at + 1)) {
      const span = { start: at, end: at + alias.name.length - 1, id: alias.id };
      if (!spans.some((other) => span.start < other.end && span.end > other.start)) spans.push(span);
    }
  }
  // "Gayo" or "Kintamani" next to bean words means the 200 g bag, not the brewed cup.
  if (BEAN_WORDS.test(plain)) {
    for (const span of spans) {
      if (span.id === "gayo-wine") span.id = "beans-gayo";
      if (span.id === "kintamani") span.id = "beans-kintamani";
    }
  }
  return spans.sort((a, b) => a.start - b.start);
}

export function findItems(text: string): string[] {
  return [...new Set(findSpans(text).map((span) => span.id))];
}

/** Exact or close menu names written by the model or a guest, resolved to ids. */
export function resolveItem(name: string): string | undefined {
  const direct = menu.find((item) => normalize(item.name) === normalize(name) || item.id === name.trim());
  if (direct) return direct.id;
  return findItems(name)[0];
}

/* ---------- orders ---------- */

const NUMBER_WORDS: Record<string, number> = {
  satu: 1, se: 1, sebiji: 1, secangkir: 1, segelas: 1, sepotong: 1, sepiring: 1, one: 1, a: 1, an: 1,
  dua: 2, two: 2, couple: 2, tiga: 3, three: 3, empat: 4, four: 4, lima: 5, five: 5,
  enam: 6, six: 6, tujuh: 7, seven: 7, delapan: 8, eight: 8, sembilan: 9, nine: 9, sepuluh: 10, ten: 10,
};

const ICED = /\b(es|ice|iced|dingin|cold)\b/;
const HOT = /\b(panas|hot|anget|hangat|warm)\b/;

const GRIND_WORDS: { grind: Grind; re: RegExp }[] = [
  { grind: "filter", re: /\b(v60|filter|pour ?over|kalita|drip)\b/ },
  { grind: "espresso", re: /\b(espresso|moka|mokapot)\b/ },
  { grind: "tubruk", re: /\b(tubruk|halus)\b/ },
  { grind: "whole", re: /\b(utuh|whole|biji utuh)\b/ },
];

/**
 * "2 kopi susu es sama 1 croissant pandan" → lines. Quantity is read just before the
 * name, hot or iced from the words around it, and the grind for beans from the text.
 */
export function parseOrder(text: string): AddLine[] {
  const plain = normalize(text);
  const spans = findSpans(text);
  const lines: AddLine[] = [];
  spans.forEach((span, index) => {
    const item = findItem(span.id);
    if (!item) return;
    const before = plain.slice(index ? spans[index - 1]!.end : 0, span.start).trim().split(" ").slice(-3);
    let qty = 1;
    for (const word of before.reverse()) {
      const value = /^\d{1,2}$/.test(word) ? Number(word) : /^\d{1,2}x$/.test(word) ? Number(word.slice(0, -1)) : NUMBER_WORDS[word];
      if (value) {
        qty = value;
        break;
      }
    }
    const after = plain.slice(span.end, spans[index + 1]?.start ?? plain.length).split(" ").slice(0, 4).join(" ");
    const near = ` ${before.join(" ")} ${plain.slice(span.start, span.end)} ${after} `;
    let temp: Temp | undefined;
    if (item.temps?.length) {
      const wantsIced = ICED.test(near) && item.temps.includes("iced");
      const wantsHot = HOT.test(near) && item.temps.includes("hot");
      temp = wantsIced && !wantsHot ? "iced" : wantsHot && !wantsIced ? "hot" : item.temps[0];
    }
    let grind: Grind | undefined;
    if (item.grind) grind = GRIND_WORDS.find((option) => option.re.test(after) || option.re.test(plain))?.grind ?? "whole";
    const line: AddLine = { id: item.id, qty: Math.max(1, Math.min(qty, 20)), ...(temp ? { temp } : {}), ...(grind ? { grind } : {}) };
    const same = lines.find((other) => other.id === line.id && other.temp === line.temp && other.grind === line.grind);
    if (same) same.qty = Math.min(20, same.qty + line.qty);
    else lines.push(line);
  });
  return lines;
}

/** True when a menu name comes right after a number: "2 kopi susu", "dua croissant". Reads as an order. */
export function hasQuantity(text: string): boolean {
  const plain = normalize(text);
  return findSpans(text).some((span) => {
    const words = plain.slice(0, span.start).trim().split(" ").slice(-2);
    return words.some((word) => /^\d{1,2}x?$/.test(word) || (word.length > 2 && NUMBER_WORDS[word] !== undefined));
  });
}

/** Checks lines that came from the model: known items, sane amounts, valid options. */
export function cleanLines(raw: unknown): AddLine[] {
  if (!Array.isArray(raw)) return [];
  const out: AddLine[] = [];
  for (const entry of raw.slice(0, 8)) {
    if (!entry || typeof entry !== "object") continue;
    const record = entry as Record<string, unknown>;
    const id = resolveItem(String(record.item ?? record.id ?? ""));
    const item = id ? findItem(id) : undefined;
    if (!item) continue;
    const qty = Math.max(1, Math.min(20, Math.round(Number(record.qty) || 1)));
    const tempRaw = String(record.temp ?? "").toLowerCase();
    const wanted: Temp | undefined = /ice|es|cold|dingin/.test(tempRaw) ? "iced" : /hot|panas|warm/.test(tempRaw) ? "hot" : undefined;
    const temp = item.temps?.length ? (wanted && item.temps.includes(wanted) ? wanted : item.temps[0]) : undefined;
    const grindRaw = String(record.grind ?? "").toLowerCase();
    const grind: Grind | undefined = item.grind ? (GRIND_WORDS.find((option) => option.re.test(` ${grindRaw} `))?.grind ?? "whole") : undefined;
    out.push({ id: item.id, qty, ...(temp ? { temp } : {}), ...(grind ? { grind } : {}) });
  }
  return out;
}
