import assert from "node:assert/strict";
import { test } from "node:test";
import { askAgent, cleanReply, finish, houseStyle, offeredItems } from "../src/lib/chat/agent.ts";
import { cleanLines, detectLang, findItems, parseOrder } from "../src/lib/chat/parse.ts";
import { systemPrompt } from "../src/lib/chat/prompt.ts";
import { intentOf, quickReply } from "../src/lib/chat/quick.ts";
import type { ChatTurn } from "../src/lib/chat/types.ts";

const ask = (content: string, lang: "id" | "en" = "id") => quickReply([{ role: "user", content }], lang, new Date("2026-12-19T05:00:00Z"));

test("menu names are found the way guests write them", () => {
  assert.deepEqual(findItems("mau kopsu sama capucino"), ["kopi-susu-sela", "cappuccino"]);
  assert.deepEqual(findItems("croissant pandan"), ["croissant-pandan"]);
  assert.deepEqual(findItems("es kopi pandan"), ["es-kopi-pandan"]);
  assert.deepEqual(findItems("biji gayo buat v60"), ["beans-gayo"]);
  assert.deepEqual(findItems("gayo wine panas"), ["gayo-wine"]);
  assert.deepEqual(findItems("two flat whites"), ["flat-white"]);
  assert.deepEqual(findItems("cuaca hari ini"), []);
});

test("orders are read with quantity, hot or iced, and grind", () => {
  assert.deepEqual(parseOrder("pesan 2 kopi susu es sama 1 croissant pandan"), [
    { id: "kopi-susu-sela", qty: 2, temp: "iced" },
    { id: "croissant-pandan", qty: 1 },
  ]);
  assert.deepEqual(parseOrder("dua cappuccino panas"), [{ id: "cappuccino", qty: 2, temp: "hot" }]);
  assert.deepEqual(parseOrder("americano"), [{ id: "americano", qty: 1, temp: "iced" }]);
  assert.deepEqual(parseOrder("beli house blend giling espresso"), [{ id: "beans-house", qty: 1, grind: "espresso" }]);
  // Iced is not offered for a flat white, so the default stays.
  assert.deepEqual(parseOrder("1 flat white es"), [{ id: "flat-white", qty: 1, temp: "hot" }]);
});

test("lines from the model are checked against the menu", () => {
  assert.deepEqual(cleanLines([{ item: "Kopi Susu Sela", qty: 2, temp: "iced" }, { item: "Pizza", qty: 1 }, { item: "Butter Croissant", qty: 99 }]), [
    { id: "kopi-susu-sela", qty: 2, temp: "iced" },
    { id: "butter-croissant", qty: 20 },
  ]);
  assert.deepEqual(cleanLines("nope"), []);
});

test("language is read from the message", () => {
  assert.equal(detectLang("lagi buka nggak?"), "id");
  assert.equal(detectLang("are you open now?"), "en");
  assert.equal(detectLang("checkout"), undefined);
});

test("quick mode: order goes to the cart", () => {
  const reply = ask("pesan 2 kopi susu es sama 1 croissant pandan");
  assert.equal(reply.actions[0]?.type, "add");
  assert.equal(reply.cards[0]?.type, "added");
  assert.match(reply.reply, /2× \*\*Kopi Susu Sela\*\* \(es\)/);
  assert.match(reply.memo ?? "", /^\[catatan sistem: masuk keranjang 2x kopi-susu-sela iced, 1x croissant-pandan\]$/);
  // A number before a menu name is an order, even without "pesan".
  assert.equal(ask("2 iced kopi susu and 1 croissant pandan", "en").actions[0]?.type, "add");
});

test("quick mode: questions about an item show it, they do not order it", () => {
  const reply = ask("berapa harga cappuccino?");
  assert.deepEqual(reply.actions, []);
  assert.deepEqual(reply.cards, [{ type: "items", ids: ["cappuccino"] }]);
  assert.match(reply.reply, /Rp28\.000/);
});

test("quick mode: recommendations by mood, with cards and chips", () => {
  assert.deepEqual(ask("yang seger apa?").cards, [{ type: "items", ids: ["espresso-tonic", "es-kopi-pandan", "teh-rosella"] }]);
  assert.deepEqual(ask("ada yang tanpa kafein?").cards, [{ type: "items", ids: ["wedang-uwuh", "teh-rosella", "cokelat-sela"] }]);
  assert.deepEqual(ask("what's good for someone who doesn't drink coffee", "en").cards, [{ type: "items", ids: ["wedang-uwuh", "teh-rosella", "cokelat-sela"] }]);
  const rec = ask("rekomendasi dong");
  assert.equal(rec.cards[0]?.type, "items");
  assert.ok(rec.chips.length >= 3);
});

test("quick mode: hours, place, checkout, facts and the studio", () => {
  // 05:00 UTC on a Saturday = 12:00 WIB, open until 23:00.
  const hours = ask("jam berapa tutup?");
  assert.match(hours.reply, /sampai \*\*23\.00\*\*/);
  assert.deepEqual(hours.cards, [{ type: "hours" }]);
  assert.deepEqual(ask("lokasinya di mana?").cards, [{ type: "place" }]);
  assert.deepEqual(ask("checkout").actions, [{ type: "checkout" }]);
  assert.match(ask("ada wifi?").reply, /100 Mbps/);
  assert.match(ask("bisa bayar pakai qris?").reply, /QRIS/);
  assert.deepEqual(ask("kamu bot ya?").cards, [{ type: "studio" }]);
  assert.match(ask("selamat pagi").reply, /^Halo, Kak!/);
  assert.match(ask("cuaca hari ini gimana").reply, /belum yakin/);
  assert.match(ask("Are you open now?", "id").reply, /^We're open/);
});

test("intents attach the right card in AI mode", () => {
  assert.equal(intentOf("jam buka hari minggu?"), "hours");
  assert.equal(intentOf("alamatnya dimana"), "place");
  assert.equal(intentOf("udah itu aja, checkout"), "checkout");
  assert.equal(intentOf("siapa yang bikin chatbot ini?"), "about");
  assert.equal(intentOf("kopi susu enak ga"), undefined);
});

test("AI replies are cleaned, styled and get cards from bold names", () => {
  assert.equal(cleanReply("<think>hmm</think>Halo [catatan sistem: x] Kak"), "Halo  Kak");
  assert.equal(houseStyle("Kami buka sampai 22:00 ya, Kak.", "id"), "Kami buka sampai 22.00 ya, Kak.");
  assert.equal(houseStyle("Yes, Kak! We have fast WiFi and you can work here.", "en"), "Yes! We have fast WiFi and you can work here.");
  assert.equal(houseStyle("Kak, we close at 11 pm and you can stay.", "en"), "We close at 11 pm and you can stay.");
  assert.deepEqual(offeredItems("Coba **Croissant Pandan** atau **Kopi Susu Sela** ya."), ["croissant-pandan", "kopi-susu-sela"]);
  const history: ChatTurn[] = [{ role: "user", content: "rekomendasi dong" }];
  const answer = finish("Coba **Espresso Tonic**, segar banget.", [], history, "id");
  assert.deepEqual(answer.cards, [{ type: "items", ids: ["espresso-tonic"] }]);
  assert.equal(answer.chips[0], "Pesan 1 Espresso Tonic");
});

test("the system prompt carries the real menu and the clock", () => {
  const prompt = systemPrompt(new Date("2026-12-19T05:00:00Z"), "id");
  assert.match(prompt, /Kopi Susu Sela, 24: /);
  assert.match(prompt, /Reply in Indonesian/);
  assert.match(prompt, /NOW: Saturday 12:00 WIB\. The cafe is OPEN/);
  assert.ok(prompt.length < 9000, `prompt is ${prompt.length} chars`);
});

test("AI mode calls the tool, then the cart action comes from checked data", async () => {
  const calls: unknown[] = [];
  const original = globalThis.fetch;
  globalThis.fetch = (async (_url: string, init: { body: string }) => {
    const body = JSON.parse(init.body);
    calls.push(body);
    const message =
      calls.length === 1
        ? { content: null, tool_calls: [{ id: "c1", type: "function", function: { name: "add_to_cart", arguments: JSON.stringify({ items: [{ item: "Kopi Susu Sela", qty: 2, temp: "iced" }, { item: "Pizza", qty: 1 }] }) } }] }
        : { content: "Siap Kak, 2 **Kopi Susu Sela** es sudah masuk keranjang!" };
    return new Response(JSON.stringify({ choices: [{ message }] }), { status: 200 });
  }) as typeof fetch;
  try {
    const result = await askAgent("test-key", [{ role: "user", content: "pesen 2 kopi susu es sama pizza" }], "id", new Date("2026-12-19T05:00:00Z"));
    assert.ok(result.answer);
    assert.deepEqual(result.answer.actions, [{ type: "add", lines: [{ id: "kopi-susu-sela", qty: 2, temp: "iced" }] }]);
    assert.equal(result.answer.cards[0]?.type, "added");
    assert.equal(calls.length, 2);
  } finally {
    globalThis.fetch = original;
  }
});

test("AI mode gives up cleanly when the key is refused", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = (async () => new Response("{}", { status: 401 })) as typeof fetch;
  try {
    const result = await askAgent("bad", [{ role: "user", content: "halo" }], "id");
    assert.equal(result.answer, undefined);
  } finally {
    globalThis.fetch = original;
  }
});
