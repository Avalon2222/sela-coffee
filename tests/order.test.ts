import assert from "node:assert/strict";
import test from "node:test";
import { categories, menu } from "../src/content/menu.ts";
import { clock, rupiah } from "../src/lib/format.ts";
import { jakartaNow, openStatus, pickupSlots } from "../src/lib/hours.ts";
import { cartCount, cartTotal, lineKey, missingFields, orderCode, whatsappLink, whatsappMessage, type CartLine, type Checkout } from "../src/lib/order.ts";

test("rupiah uses dots as thousands separators", () => {
  assert.equal(rupiah(24000), "Rp24.000");
  assert.equal(rupiah(1250000), "Rp1.250.000");
  assert.equal(rupiah(500), "Rp500");
});

test("clock pads hours and minutes", () => {
  assert.equal(clock(7 * 60), "07.00");
  assert.equal(clock(22 * 60 + 30, ":"), "22:30");
});

test("menu ids are unique, every item has a known category and bilingual text", () => {
  const ids = new Set(menu.map((item) => item.id));
  assert.equal(ids.size, menu.length);
  const cats = new Set(categories.map((c) => c.id));
  for (const item of menu) {
    assert.ok(cats.has(item.category), item.id);
    assert.ok(item.desc.id && item.desc.en, item.id);
    assert.ok(item.price > 0 && item.price % 1000 === 0, item.id);
  }
});

test("jakartaNow shifts UTC by seven hours", () => {
  // 2026-12-19 23:30 UTC is Sunday 06:30 in Jakarta.
  const t = jakartaNow(new Date("2026-12-19T23:30:00Z"));
  assert.equal(t.day, 0);
  assert.equal(t.minutes, 6 * 60 + 30);
  assert.equal(t.dateKey, "20261220");
});

test("open status before, during and after opening hours", () => {
  // Saturday 2026-12-19, 10:00 WIB = 03:00 UTC. Saturday closes at 23:00.
  const during = openStatus(new Date("2026-12-19T03:00:00Z"));
  assert.equal(during.open, true);
  if (during.open) assert.equal(during.closesAt, 23 * 60);

  // Sunday 06:30 WIB: opens at 08:00 today.
  const before = openStatus(new Date("2026-12-19T23:30:00Z"));
  assert.equal(before.open, false);
  if (!before.open) {
    assert.equal(before.today, true);
    assert.equal(before.opensAt, 8 * 60);
  }

  // Sunday 22:30 WIB: closed, opens Monday 07:00.
  const after = openStatus(new Date("2026-12-20T15:30:00Z"));
  assert.equal(after.open, false);
  if (!after.open) {
    assert.equal(after.today, false);
    assert.equal(after.opensDay, 1);
    assert.equal(after.opensAt, 7 * 60);
  }
});

test("pickup slots start 15 minutes out on the quarter hour and stop at last order", () => {
  // Saturday 21:52 WIB → first slot 22:15 (21:52 + 15 = 22:07, rounded up), last order 22:30.
  const slots = pickupSlots(new Date("2026-12-19T14:52:00Z"));
  assert.deepEqual(
    slots.map((s) => s.minutes),
    [22 * 60 + 15, 22 * 60 + 30],
  );
  assert.ok(slots.every((s) => !s.nextDay));

  // Saturday 22:40 WIB → past last order, slots move to Sunday from 08:15.
  const late = pickupSlots(new Date("2026-12-19T15:40:00Z"));
  assert.equal(late[0].minutes, 8 * 60 + 15);
  assert.ok(late.every((s) => s.nextDay));
});

const lines: CartLine[] = [
  { key: lineKey("kopi-susu-sela", "iced"), id: "kopi-susu-sela", temp: "iced", qty: 2 },
  { key: lineKey("croissant-pandan"), id: "croissant-pandan", qty: 1 },
  { key: lineKey("beans-house", undefined, "filter"), id: "beans-house", grind: "filter", qty: 1 },
];

test("cart totals", () => {
  assert.equal(cartCount(lines), 4);
  assert.equal(cartTotal(lines), 24000 * 2 + 28000 + 85000);
});

test("WhatsApp message lists items, total and order details", () => {
  const checkout: Checkout = { name: " Rara ", type: "pickup", time: 14 * 60 + 30, payment: "qris", note: "Es dikit ya" };
  const msg = whatsappMessage(lines, checkout, "id", "SL-1219-4821");
  assert.match(msg, /^Halo Sela! Saya mau pesan:/);
  assert.match(msg, /1\. Kopi Susu Sela \(Es\) x2 — Rp48\.000/);
  assert.match(msg, /3\. House Blend Sela · 200 g \(Giling V60 \/ filter\) x1 — Rp85\.000/);
  assert.match(msg, /\*Total: Rp161\.000\*/);
  assert.match(msg, /Nama: Rara\n/);
  assert.match(msg, /Pesanan: Ambil di tempat · 14\.30/);
  assert.match(msg, /Catatan: Es dikit ya/);
  assert.doesNotMatch(msg, /Subtotal/);
  assert.match(msg, /No\. pesanan: \*SL-1219-4821\*/);

  const en = whatsappMessage(lines, { name: "Sam", type: "delivery", time: null, address: "Jl. Tirtodipuran 5", payment: "cash" }, "en", "SL-1");
  assert.match(en, /Order: Delivery · as soon as possible/);
  assert.match(en, /Subtotal: Rp161\.000\nDelivery fee: confirmed by staff/);
  assert.match(en, /Address: Jl\. Tirtodipuran 5/);
});

test("whatsappLink falls back to the contact picker without a number", () => {
  assert.equal(whatsappLink("a b", ""), "https://wa.me/?text=a%20b");
  assert.equal(whatsappLink("hi", "6281234567890"), "https://wa.me/6281234567890?text=hi");
});

test("missingFields checks items, name and delivery address", () => {
  const base: Checkout = { name: "", type: "delivery", time: null, payment: "qris" };
  assert.deepEqual(missingFields([], base), ["items", "name", "address"]);
  assert.deepEqual(missingFields(lines, { ...base, name: "Rara", address: "Jl. Parangtritis 88" }), []);
  assert.deepEqual(missingFields(lines, { ...base, type: "pickup", name: "Rara" }), []);
});

test("order code format", () => {
  assert.equal(orderCode(new Date("2026-12-19T03:00:00Z"), () => 0.5), "SL-1219-5500");
});
