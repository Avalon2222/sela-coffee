import { findItem, grindLabel, tempLabel, type Grind, type Temp } from "../content/menu.ts";
import { site, type Lang } from "../content/site.ts";
import { clock, rupiah } from "./format.ts";

export type CartLine = { key: string; id: string; qty: number; temp?: Temp; grind?: Grind };

export type OrderType = "pickup" | "dinein" | "delivery";
export type Payment = "qris" | "cash" | "transfer";

export type Checkout = {
  name: string;
  type: OrderType;
  /** Minutes since midnight for pickup; null = as soon as possible. */
  time: number | null;
  nextDay?: boolean;
  table?: string;
  address?: string;
  payment: Payment;
  note?: string;
};

export function lineKey(id: string, temp?: Temp, grind?: Grind): string {
  return [id, temp, grind].filter(Boolean).join(":");
}

export function lineLabel(line: CartLine, lang: Lang): string {
  const item = findItem(line.id);
  if (!item) return line.id;
  const extras = [line.temp && tempLabel[line.temp][lang], line.grind && grindLabel[line.grind][lang]].filter(Boolean);
  return extras.length ? `${item.name} (${extras.join(", ")})` : item.name;
}

export function lineTotal(line: CartLine): number {
  return (findItem(line.id)?.price ?? 0) * line.qty;
}

export function cartTotal(lines: CartLine[]): number {
  return lines.reduce((sum, line) => sum + lineTotal(line), 0);
}

export function cartCount(lines: CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.qty, 0);
}

/** Short, readable order code like "SL-1219-4821". */
export function orderCode(now: Date = new Date(), random: () => number = Math.random): string {
  const shifted = new Date(now.getTime() + 7 * 3_600_000);
  const mmdd = `${String(shifted.getUTCMonth() + 1).padStart(2, "0")}${String(shifted.getUTCDate()).padStart(2, "0")}`;
  return `SL-${mmdd}-${String(Math.floor(random() * 9000) + 1000)}`;
}

const words = {
  id: {
    hello: `Halo ${site.shortName}! Saya mau pesan:`,
    subtotal: "Subtotal",
    delivery: "Ongkir",
    deliveryNote: "dikonfirmasi admin",
    total: "Total",
    name: "Nama",
    type: "Pesanan",
    pickup: "Ambil di tempat",
    dinein: "Makan di tempat",
    deliveryType: "Diantar",
    asap: "secepatnya",
    tomorrow: "besok",
    table: "Meja",
    address: "Alamat",
    payment: "Bayar",
    note: "Catatan",
    code: "No. pesanan",
    thanks: "Terima kasih!",
    pay: { qris: "QRIS", cash: "Tunai di kasir", transfer: "Transfer bank" },
  },
  en: {
    hello: `Hi ${site.shortName}! I'd like to order:`,
    subtotal: "Subtotal",
    delivery: "Delivery fee",
    deliveryNote: "confirmed by staff",
    total: "Total",
    name: "Name",
    type: "Order",
    pickup: "Pickup",
    dinein: "Dine-in",
    deliveryType: "Delivery",
    asap: "as soon as possible",
    tomorrow: "tomorrow",
    table: "Table",
    address: "Address",
    payment: "Payment",
    note: "Note",
    code: "Order no.",
    thanks: "Thank you!",
    pay: { qris: "QRIS", cash: "Cash at the counter", transfer: "Bank transfer" },
  },
};

/** The WhatsApp message, using WhatsApp's own *bold* formatting. */
export function whatsappMessage(lines: CartLine[], checkout: Checkout, lang: Lang, code: string): string {
  const w = words[lang];
  const items = lines.map((line, i) => `${i + 1}. ${lineLabel(line, lang)} x${line.qty} — ${rupiah(lineTotal(line))}`);
  const subtotal = cartTotal(lines);

  const when = checkout.time === null ? w.asap : `${checkout.nextDay ? `${w.tomorrow} ` : ""}${clock(checkout.time)}`;
  const typeLine =
    checkout.type === "pickup"
      ? `${w.pickup} · ${when}`
      : checkout.type === "dinein"
        ? `${w.dinein}${checkout.table ? ` · ${w.table} ${checkout.table}` : ""}`
        : `${w.deliveryType} · ${when}`;

  const out = [w.hello, "", ...items, ""];
  if (checkout.type === "delivery") out.push(`${w.subtotal}: ${rupiah(subtotal)}`, `${w.delivery}: ${w.deliveryNote}`);
  out.push(`*${w.total}: ${rupiah(subtotal)}${checkout.type === "delivery" ? " + " + w.delivery.toLowerCase() : ""}*`, "");
  out.push(`${w.name}: ${checkout.name.trim()}`, `${w.type}: ${typeLine}`);
  if (checkout.type === "delivery" && checkout.address?.trim()) out.push(`${w.address}: ${checkout.address.trim()}`);
  out.push(`${w.payment}: ${w.pay[checkout.payment]}`);
  if (checkout.note?.trim()) out.push(`${w.note}: ${checkout.note.trim()}`);
  out.push("", `${w.code}: *${code}*`, w.thanks);
  return out.join("\n");
}

/**
 * wa.me link. With a number it opens a chat with the café; without one (this demo)
 * WhatsApp asks which contact to send the prepared message to.
 */
export function whatsappLink(message: string, number: string = site.whatsapp): string {
  const text = encodeURIComponent(message);
  return number ? `https://wa.me/${number}?text=${text}` : `https://wa.me/?text=${text}`;
}

/** What still has to be filled in before the order can be sent. Empty = ready. */
export function missingFields(lines: CartLine[], checkout: Checkout): ("items" | "name" | "address")[] {
  const missing: ("items" | "name" | "address")[] = [];
  if (!lines.length) missing.push("items");
  if (checkout.name.trim().length < 2) missing.push("name");
  if (checkout.type === "delivery" && (checkout.address ?? "").trim().length < 8) missing.push("address");
  return missing;
}
