import { findItem, tempLabel, grindLabel } from "../../content/menu.ts";
import { days, site } from "../../content/site.ts";
import { clock, rupiah } from "../format.ts";
import { openStatus } from "../hours.ts";
import { detectLang, findItems, hasQuantity, normalize, parseOrder } from "./parse.ts";
import type { AddLine, Card, ChatReply, ChatTurn, Lang } from "./types.ts";

type Answer = Omit<ChatReply, "mode">;

const has = (plain: string, re: RegExp) => re.test(plain);

/* ---------- shared wording ---------- */

export function lineText(line: AddLine, lang: Lang): string {
  const item = findItem(line.id)!;
  const extras = [line.temp && tempLabel[line.temp][lang], line.grind && grindLabel[line.grind][lang]].filter(Boolean).join(", ");
  return `${line.qty}× **${item.name}**${extras ? ` (${extras.toLowerCase()})` : ""}`;
}

export function linesTotal(lines: AddLine[]): number {
  return lines.reduce((sum, line) => sum + (findItem(line.id)?.price ?? 0) * line.qty, 0);
}

/** "Buka sampai 22.00" / "Closed, opens Saturday at 07:00", in Jakarta time. */
export function statusText(lang: Lang, now: Date = new Date()): string {
  const status = openStatus(now);
  const sep = lang === "id" ? "." : ":";
  if (status.open) {
    return lang === "id"
      ? `Lagi buka sekarang, sampai **${clock(status.closesAt)}** (last order ${clock(status.lastOrderAt)}).`
      : `We're open right now until **${clock(status.closesAt, sep)}** (last order ${clock(status.lastOrderAt, sep)}).`;
  }
  const when = status.today ? (lang === "id" ? "nanti" : "today") : days[lang][status.opensDay];
  return lang === "id"
    ? `Sekarang lagi tutup, Kak. Buka lagi ${when} jam **${clock(status.opensAt)}**, tapi pesanan tetap bisa masuk sebagai pre-order.`
    : `We're closed right now and open again ${status.today ? "today" : `on ${when}`} at **${clock(status.opensAt, sep)}**. You can still pre-order.`;
}

/** Chips that fit most moments. */
function defaultChips(lang: Lang, cartLike = false): string[] {
  return lang === "id"
    ? [cartLike ? "Checkout sekarang" : "Rekomendasi kopi", "Lagi buka nggak?", "Yang tanpa kafein", "Lokasinya di mana?"]
    : [cartLike ? "Check out now" : "Recommend a coffee", "Are you open now?", "Caffeine-free options", "Where are you?"];
}

/* ---------- recommendations ---------- */

type Pick = { re: RegExp; ids: string[]; id: string; en: string };

const PICKS: Pick[] = [
  {
    re: /\b(tanpa kafein|non ?kafein|no caffeine|caffeine free|decaf|ga ngopi|gak ngopi|nggak ngopi|tidak minum kopi|selain kopi|non kopi|non coffee|not coffee|bukan kopi|no coffee|without coffee|don t drink coffee|doesn t drink coffee|dont drink coffee|doesnt drink coffee)\b/,
    ids: ["wedang-uwuh", "teh-rosella", "cokelat-sela"],
    id: "Buat rehat dari kafein, coba **Wedang Uwuh** yang hangat rempah, **Teh Rosella Madu** yang asam-manis segar, atau **Cokelat Sela** kalau lagi pengen yang creamy.",
    en: "For a caffeine break, try the spiced **Wedang Uwuh**, the tart and fresh **Teh Rosella Madu**, or the creamy **Cokelat Sela**.",
  },
  {
    re: /\b(vegan|oat|plant based|dairy free|tanpa susu|ga minum susu|lactose|laktosa)\b/,
    ids: ["espresso-tonic", "americano", "banana-bread"],
    id: "Yang aman vegan: **Espresso Tonic**, **Americano**, dan **Banana Bread Gula Aren**. Semua minuman susu juga bisa diganti oat milk, tinggal tulis di catatan.",
    en: "Vegan-friendly picks: **Espresso Tonic**, **Americano** and **Banana Bread Gula Aren**. Any milk drink can be made with oat milk too.",
  },
  {
    re: /\b(seger|segar|fresh|refreshing|panas banget|gerah|terik|hot day|siang bolong)\b/,
    ids: ["espresso-tonic", "es-kopi-pandan", "teh-rosella"],
    id: "Lagi gerah? **Espresso Tonic** paling nyegerin, **Es Kopi Pandan** manisnya pas dan wangi, atau **Teh Rosella Madu** kalau mau tanpa kafein.",
    en: "Hot out there? **Espresso Tonic** is the most refreshing, **Es Kopi Pandan** is fragrant and gently sweet, and **Teh Rosella Madu** is caffeine-free.",
  },
  {
    re: /\b(kuat|strong|pahit|bitter|ngantuk|melek|bold|nendang|intense|deadline|begadang)\b/,
    ids: ["flat-white", "americano", "toraja"],
    id: "Biar melek: **Flat White** dengan ristretto ganda, **Americano** yang bersih, atau manual brew **Toraja Sapan · Sulawesi** yang earthy dan cokelat gelap.",
    en: "To wake you up: a **Flat White** with a double ristretto, a clean **Americano**, or a **Toraja Sapan · Sulawesi** pour-over with dark chocolate notes.",
  },
  {
    re: /\b(manis|sweet|susu|milky|creamy|ga suka pahit|gak suka pahit|nggak suka pahit|pemula|baru ngopi)\b/,
    ids: ["kopi-susu-sela", "es-kopi-pandan", "cokelat-sela"],
    id: "Yang manis dan ramah buat semua: **Kopi Susu Sela** dengan gula aren, **Es Kopi Pandan**, atau **Cokelat Sela** kalau mau tanpa kopi.",
    en: "Sweet and easy-going: **Kopi Susu Sela** with palm sugar, **Es Kopi Pandan**, or **Cokelat Sela** if you'd rather skip coffee.",
  },
  {
    re: /\b(manual|v60|single origin|pour ?over|filter|seduh|kalita|fruity|asam|acidity|specialty)\b/,
    ids: ["gayo-wine", "kintamani", "flores"],
    id: "Manual brew hari ini: **Gayo Wine · Aceh** (anggur merah, kakao), **Kintamani Natural · Bali** (jeruk, gula aren), dan **Flores Bajawa · NTT** (kacang panggang, karamel). Bisa panas atau es.",
    en: "On manual brew today: **Gayo Wine · Aceh** (red grape, cacao), **Kintamani Natural · Bali** (orange, palm sugar) and **Flores Bajawa · NTT** (roasted nut, caramel). Hot or iced.",
  },
  {
    re: /\b(sarapan|breakfast|pagi|morning|brunch)\b/,
    ids: ["sourdough-telur", "croissant-pandan", "kopi-susu-sela"],
    id: "Buat sarapan, **Sourdough Telur Orak-arik** paling mengenyangkan, **Croissant Pandan** kalau mau yang ringan, ditemani **Kopi Susu Sela**.",
    en: "For breakfast, **Sourdough Telur Orak-arik** is the filling one, **Croissant Pandan** the light one, with a **Kopi Susu Sela** on the side.",
  },
  {
    re: /\b(lapar|laper|makan|makanan|food|hungry|eat|berat|nasi|lunch|dinner|meal|meals|makan siang|makan malam)\b/,
    ids: ["nasi-goreng-kampung", "mie-godog", "sourdough-telur"],
    id: "Yang bikin kenyang: **Nasi Goreng Kampung** dengan sambal matah, **Mie Godog Jawa** yang dimasak di arang, atau **Sourdough Telur Orak-arik**.",
    en: "To fill you up: **Nasi Goreng Kampung** with sambal matah, charcoal-cooked **Mie Godog Jawa**, or **Sourdough Telur Orak-arik**.",
  },
  {
    re: /\b(ngemil|camilan|cemilan|snack|pastry|kue|manis manis|dessert|roti)\b/,
    ids: ["croissant-pandan", "banana-bread", "kue-lumpur"],
    id: "Buat ngemil: **Croissant Pandan** signature kami (biasanya habis sebelum jam 2), **Banana Bread Gula Aren**, atau **Kue Lumpur Kentang**.",
    en: "For a snack: our signature **Croissant Pandan** (usually gone by 2 pm), **Banana Bread Gula Aren**, or **Kue Lumpur Kentang**.",
  },
  {
    re: /\b(oleh oleh|oleh|bawa pulang|take home|beans|biji|bubuk|hadiah|gift|souvenir|di rumah|at home)\b/,
    ids: ["beans-house", "beans-gayo", "beans-kintamani"],
    id: "Buat dibawa pulang ada biji kopi 200 g sangrai minggu ini: **House Blend Sela · 200 g** buat kopi susu di rumah, **Gayo Wine · 200 g** dan **Kintamani Natural · 200 g** buat V60. Bisa digiling sesuai alat seduh.",
    en: "To take home, 200 g bags roasted this week: **House Blend Sela · 200 g** for white coffee at home, **Gayo Wine · 200 g** and **Kintamani Natural · 200 g** for the V60. We grind to order.",
  },
  {
    re: /\b(murah|hemat|budget|cheap|affordable|irit|kantong|tanggal tua)\b/,
    ids: ["americano", "wedang-uwuh", "kue-lumpur"],
    id: "Yang ramah kantong: **Americano** Rp22.000, **Wedang Uwuh** Rp22.000, dan **Kue Lumpur Kentang** Rp15.000.",
    en: "Easy on the wallet: **Americano** Rp22.000, **Wedang Uwuh** Rp22.000 and **Kue Lumpur Kentang** Rp15.000.",
  },
  {
    re: /\b(lokal|khas|jogja|jawa|tradisional|local|traditional|indonesian)\b/,
    ids: ["kopi-susu-sela", "wedang-uwuh", "mie-godog"],
    id: "Rasa lokal yang wajib: **Kopi Susu Sela** dengan gula aren Kulon Progo, **Wedang Uwuh** khas Imogiri, dan **Mie Godog Jawa**.",
    en: "The local must-tries: **Kopi Susu Sela** with Kulon Progo palm sugar, **Wedang Uwuh** from Imogiri, and **Mie Godog Jawa**.",
  },
];

const RECOMMEND =
  /\b(rekomendasi|rekomen|rekom|recommend|saran|saranin|suggest|enak|best ?seller|favorit|favourite|favorite|paling laris|terlaris|signature|andalan|bingung|pilihin|what should|apa yang|cocok|must try|wajib)\b/;

function pickAnswer(pick: Pick, lang: Lang): Answer {
  return {
    reply: pick[lang],
    cards: [{ type: "items", ids: pick.ids }],
    actions: [],
    chips: pick.ids.slice(0, 2).map((id) => (lang === "id" ? `Pesan 1 ${findItem(id)!.name}` : `Order 1 ${findItem(id)!.name}`)).concat(lang === "id" ? ["Yang lain dong"] : ["Something else"]),
  };
}

function recommend(plain: string, lang: Lang): Answer | undefined {
  const pick = PICKS.find((entry) => entry.re.test(plain));
  if (pick) return pickAnswer(pick, lang);
  if (!RECOMMEND.test(plain)) return undefined;
  const ids = ["kopi-susu-sela", "croissant-pandan", "gayo-wine"];
  return {
    reply:
      lang === "id"
        ? "Kalau baru pertama ke Sela, mulai dari **Kopi Susu Sela** yang paling laris, **Croissant Pandan** signature kami, dan **Gayo Wine · Aceh** kalau suka manual brew yang fruity. Lagi pengen yang manis, segar, atau kuat?"
        : "First time at Sela? Start with **Kopi Susu Sela**, our best seller, the signature **Croissant Pandan**, and **Gayo Wine · Aceh** if you like a fruity pour-over. In the mood for sweet, fresh or strong?",
    cards: [{ type: "items", ids }],
    actions: [],
    chips: lang === "id" ? ["Yang manis", "Yang seger", "Yang kuat", "Tanpa kafein"] : ["Something sweet", "Something refreshing", "Something strong", "Caffeine-free"],
  };
}

/* ---------- facts ---------- */

type Fact = { re: RegExp; answer: (lang: Lang) => Answer };

const address = `${site.address.street}, ${site.address.area}, ${site.address.city}`;

const FACTS: Fact[] = [
  {
    re: /\b(wifi|wi fi|internet|colokan|stopkontak|socket|plug|kerja|wfc|work from|working|laptop|nugas|meeting online|zoom)\b/,
    answer: (lang) => ({
      reply:
        lang === "id"
          ? "Aman buat kerja, Kak: WiFi 100 Mbps, colokan di tiap meja, dan ruang dalamnya adem. Password WiFi ada di struk atau tanya kasir ya."
          : "Great for working: 100 Mbps WiFi, a socket at every table and a cool indoor room. The WiFi password is on your receipt.",
      cards: [],
      actions: [],
      chips: lang === "id" ? ["Kopi biar melek", "Jam bukanya?", "Ada makanan berat?"] : ["Something strong", "Opening hours?", "Any proper meals?"],
    }),
  },
  {
    re: /\b(parkir|parking|park|mobil|motor|car)\b/,
    answer: (lang) => ({
      reply: lang === "id" ? `Ada parkir motor dan mobil di depan, Kak. Alamatnya ${address}.` : `There's parking for motorbikes and cars out front. We're at ${address}.`,
      cards: [{ type: "place" }],
      actions: [],
      chips: defaultChips(lang),
    }),
  },
  {
    re: /\b(hewan|anjing|kucing|pet|pets|dog|cat|anabul)\b/,
    answer: (lang) => ({
      reply: lang === "id" ? "Boleh bawa anabul di area outdoor ya, Kak. Kami siapkan air minum juga." : "Pets are welcome in the outdoor area, and we'll bring them water too.",
      cards: [],
      actions: [],
      chips: defaultChips(lang),
    }),
  },
  {
    re: /\b(mushola|musholla|musala|sholat|shalat|solat|prayer|pray)\b/,
    answer: (lang) => ({
      reply: lang === "id" ? "Ada mushola di bagian belakang, Kak, lengkap dengan tempat wudhu." : "There's a prayer room at the back, with a place for wudu.",
      cards: [],
      actions: [],
      chips: defaultChips(lang),
    }),
  },
  {
    re: /\b(antar|diantar|anter|delivery|deliver|kirim ke|ongkir|ongkos kirim|gofood|grabfood|shopeefood|ojol|kurir)\b/,
    answer: (lang) => ({
      reply:
        lang === "id"
          ? `Bisa diantar dalam radius sekitar ${site.deliveryKm} km dari Prawirotaman. Pilih **Diantar** waktu checkout, isi alamat, nanti ongkirnya dikonfirmasi admin lewat WhatsApp.`
          : `We deliver within about ${site.deliveryKm} km of Prawirotaman. Choose **Delivery** at checkout and add your address; staff confirm the fee on WhatsApp.`,
      cards: [],
      actions: [],
      chips: lang === "id" ? ["Rekomendasi kopi", "Bayarnya pakai apa?", "Lihat keranjang"] : ["Recommend a coffee", "How can I pay?", "View my cart"],
    }),
  },
  {
    re: /\b(bayar|pembayaran|qris|cash|tunai|transfer|debit|kartu|card|pay|payment|ewallet|e wallet|gopay|ovo|dana)\b/,
    answer: (lang) => ({
      reply:
        lang === "id"
          ? "Bisa pakai **QRIS** (semua e-wallet dan m-banking), **transfer bank**, atau **tunai** di kasir. Untuk pesanan antar, dibayar dulu sebelum berangkat ya."
          : "We take **QRIS** (any e-wallet or banking app), **bank transfer** or **cash** at the counter. Delivery orders are paid before they leave.",
      cards: [],
      actions: [],
      chips: defaultChips(lang),
    }),
  },
  {
    re: /\b(reservasi|reserve|reservation|booking|book|acara|event|arisan|rapat|workshop|rombongan|ulang tahun|birthday|private|grup|group|ramean|rame rame)\b/,
    answer: (lang) => ({
      reply:
        lang === "id"
          ? "Bisa, Kak. Ruang belakang muat sampai **20 orang** untuk arisan, rapat, atau workshop kecil. Kabari kami minimal H-2 lewat WhatsApp biar menu dan jamnya disiapkan."
          : "Of course. Our back room seats up to **20 people** for gatherings, meetings or small workshops. Message us on WhatsApp at least two days ahead so we can set the menu and time.",
      cards: [],
      actions: [],
      chips: defaultChips(lang),
    }),
  },
  {
    re: /\b(promo|diskon|discount|voucher|potongan|cashback|happy hour|bundling|paket)\b/,
    answer: (lang) => ({
      reply:
        lang === "id"
          ? "Saat ini belum ada promo yang bisa saya pastikan, Kak. Biar nggak salah info, nanti tanya langsung ke kasir ya. Mau saya rekomendasiin yang paling worth it?"
          : "I don't have any promo I can confirm right now, so please check with the counter. Want me to suggest the best value picks?",
      cards: [],
      actions: [],
      chips: lang === "id" ? ["Yang murah dong", "Rekomendasi kopi"] : ["Budget picks", "Recommend a coffee"],
    }),
  },
  {
    re: /\b(sangrai|roast|roasting|roastery|roasted|segar biji|fresh beans|asal biji|petani|farmer|origin)\b/,
    answer: (lang) => ({
      reply:
        lang === "id"
          ? "Kami sangrai sendiri tiap **Senin dan Kamis** di mesin kecil di belakang bar, dari biji yang dibeli langsung dari petani Gayo, Kintamani, Toraja, dan Flores. Kopi yang Kakak minum nggak pernah lebih dari seminggu dari sangrai."
          : "We roast in-house every **Monday and Thursday** on a small machine behind the bar, using beans bought directly from farmers in Gayo, Kintamani, Toraja and Flores. Your cup is never more than a week from the roaster.",
      cards: [],
      actions: [],
      chips: lang === "id" ? ["Biji kopi buat di rumah", "Manual brew apa aja?"] : ["Beans to take home", "What's on manual brew?"],
    }),
  },
];

/* ---------- the quick mode ---------- */

const GREETING = /^\s*(halo|hallo|hai|hay|hi|hello|hey|hei|pagi|siang|sore|malam|selamat (pagi|siang|sore|malam)|assalamualaikum|permisi|good (morning|afternoon|evening)|yo|p)\b/;
const THANKS = /\b(makasih|terima ?kasih|trims|thanks|thank you|thx|tq|mantap|mantab|sip|oke makasih|nuhun|suwun|matur nuwun)\b/;
const HOURS = /\b(buka|tutup|jam|open|opening|close|closing|closed|hours|kapan|libur|weekend|sabtu|minggu|senin|last order)\b/;
const PLACE = /\b(lokasi|alamat|dimana|di mana|where|address|location|maps?|arah|directions?|rute|tempatnya|nyampe|ke sana|kesana|letak)\b/;
const CHECKOUT = /\b(checkout|check out|keranjang|cart|kirim pesanan|lanjut bayar|selesai pesan|udah itu aja|itu aja|that s all|thats all|proceed|bayar sekarang|order now via whatsapp|lihat pesanan|my order)\b/;
const ORDER = /\b(pesan|pesen|order|mau|mao|beli|tambah|tambahin|masukin|masukkan|add|minta|ambil|bungkus|i ll have|ill have|i d like|id like|get me|i want|can i get|give me|take)\b/;
const QUESTION = /\b(berapa|harga|harganya|price|how much|cost|apa itu|apaan|itu apa|gimana|rasanya|rasa|taste|what is|whats|what s|kayak apa|isinya|enak ga|enak gak|enak nggak|ada ga|ada gak|ada nggak|tersedia)\b/;
const MENU = /\b(menu|daftar|list|apa aja|apa saja|what do you have|what s on|whats on|semua menu|full menu|minuman|drinks?|kopinya)\b/;
const ABOUT_BOT = /\b(kamu siapa|siapa kamu|anda siapa|who are you|are you (a )?(bot|ai|human|robot)|bot|robot|chatbot|ai|manusia|human|siapa yang buat|siapa yang bikin|who made|who built|bikin chatbot|buat bisnis|for my business|website kayak|web kayak|jasa|adfa)\b/;

/** The language to answer in: the guest's latest message that shows one, else the page language. */
export function replyLanguage(history: ChatTurn[], uiLang: Lang): Lang {
  for (let index = history.length - 1; index >= 0; index--) {
    const turn = history[index]!;
    const lang = turn.role === "user" ? detectLang(turn.content) : undefined;
    if (lang) return lang;
  }
  return uiLang;
}

export type Intent = "hours" | "place" | "checkout" | "about" | undefined;

/** The main topic of a message, used to attach cards in both modes. */
export function intentOf(text: string): Intent {
  const plain = normalize(text);
  if (CHECKOUT.test(plain)) return "checkout";
  if (ABOUT_BOT.test(plain)) return "about";
  if (PLACE.test(plain)) return "place";
  if (HOURS.test(plain) && !findItems(text).length) return "hours";
  return undefined;
}

function greeting(lang: Lang, now: Date): Answer {
  return {
    reply:
      lang === "id"
        ? `Halo, Kak! Saya asisten Sela. ${statusText(lang, now)} Mau dibantu pilih menu atau langsung pesan?`
        : `Hi there! I'm Sela's assistant. ${statusText(lang, now)} Want help choosing, or ready to order?`,
    cards: [],
    actions: [],
    chips: defaultChips(lang),
  };
}

export function addedAnswer(lines: AddLine[], lang: Lang): Answer {
  const list = lines.map((line) => lineText(line, lang)).join(lang === "id" ? ", " : ", ");
  return {
    reply:
      lang === "id"
        ? `Siap, ${list} sudah masuk keranjang. Mau tambah pastry, atau langsung checkout?`
        : `Done, ${list} ${lines.length > 1 || lines[0]!.qty > 1 ? "are" : "is"} in your cart. Add a pastry, or check out?`,
    cards: [{ type: "added", lines }],
    actions: [{ type: "add", lines }],
    chips: lang === "id" ? ["Checkout sekarang", "Tambah Croissant Pandan", "Rekomendasi lain"] : ["Check out now", "Add a Croissant Pandan", "More ideas"],
    memo: `[catatan sistem: masuk keranjang ${lines.map((line) => `${line.qty}x ${line.id}${line.temp ? ` ${line.temp}` : ""}`).join(", ")}]`,
  };
}

/**
 * Answers without a language model: keyword rules over the real menu, hours and FAQ.
 * Used when no model key is set, when the model is unavailable, and in the browser
 * when the network fails.
 */
export function quickReply(history: ChatTurn[], uiLang: Lang, now: Date = new Date()): Answer {
  const last = history[history.length - 1]?.content ?? "";
  const lang = replyLanguage(history.slice(-1), uiLang);
  const plain = normalize(last);
  const items = findItems(last);

  if (CHECKOUT.test(plain) && !items.length) {
    return {
      reply: lang === "id" ? "Siap, saya bukain keranjangnya. Tinggal isi nama dan jam ambil, lalu kirim lewat WhatsApp." : "Opening your cart now. Add your name and pickup time, then send it on WhatsApp.",
      cards: [],
      actions: [{ type: "checkout" }],
      chips: lang === "id" ? ["Bayarnya pakai apa?", "Bisa diantar?"] : ["How can I pay?", "Do you deliver?"],
    };
  }

  if (items.length && (ORDER.test(plain) || hasQuantity(last)) && !QUESTION.test(plain)) {
    return addedAnswer(parseOrder(last), lang);
  }

  if (items.length) {
    const ids = items.slice(0, 4);
    const lines = ids.map((id) => {
      const item = findItem(id)!;
      const notes = item.notes ? ` ${lang === "id" ? "Rasanya" : "Notes"}: ${item.notes[lang]}.` : "";
      return `**${item.name}** ${rupiah(item.price)}. ${item.desc[lang]}${notes}`;
    });
    return {
      reply: lines.join("\n\n"),
      cards: [{ type: "items", ids }],
      actions: [],
      chips: ids.slice(0, 2).map((id) => (lang === "id" ? `Pesan 1 ${findItem(id)!.name}` : `Order 1 ${findItem(id)!.name}`)).concat(lang === "id" ? ["Rekomendasi lain"] : ["More ideas"]),
    };
  }

  if (ABOUT_BOT.test(plain)) {
    return {
      reply:
        lang === "id"
          ? "Saya asisten virtual Sela, siap bantu pilih menu, cek jam buka, sampai masukin pesanan ke keranjang. Sela sendiri kafe fiktif: website dan chatbot ini proyek konsep dari studio **ADFA STONES**. Mau yang kayak gini buat bisnis Kakak?"
          : "I'm Sela's virtual assistant: I help you pick from the menu, check the hours and put orders in your cart. Sela is a fictional café, and this site and chatbot are a concept project by the studio **ADFA STONES**. Want one like it for your business?",
      cards: [{ type: "studio" }],
      actions: [],
      chips: defaultChips(lang),
    };
  }

  const words = plain.trim().split(" ").length;
  if (GREETING.test(plain) && words <= 4) return greeting(lang, now);

  if (/\b(lain|lainnya|else|other|another|more)\b/.test(plain) && !PICKS.some((entry) => entry.re.test(plain))) {
    const turns = history.filter((turn) => turn.role === "user").length;
    const pick = PICKS[(turns * 5) % PICKS.length]!;
    return pickAnswer(pick, lang);
  }

  const fact = FACTS.find((entry) => entry.re.test(plain));
  const rec = recommend(plain, lang);
  if (rec && !(fact && !RECOMMEND.test(plain))) return rec;
  if (fact) return fact.answer(lang);

  if (PLACE.test(plain)) {
    return {
      reply:
        lang === "id"
          ? `Kami di **${site.address.street}**, ${site.address.area}, ${site.address.city}. Rumah Jawa tua dengan pintu kayu hijau, dua menit jalan kaki dari ujung Jalan Prawirotaman.`
          : `We're at **${site.address.street}**, ${site.address.area}, ${site.address.city}: an old Javanese house with a green wooden door, two minutes' walk from the end of Jalan Prawirotaman.`,
      cards: [{ type: "place" }],
      actions: [],
      chips: lang === "id" ? ["Ada parkir?", "Lagi buka nggak?", "Bisa diantar?"] : ["Is there parking?", "Are you open now?", "Do you deliver?"],
    };
  }

  if (HOURS.test(plain)) {
    return {
      reply: statusText(lang, now),
      cards: [{ type: "hours" }],
      actions: [],
      chips: lang === "id" ? ["Pesan buat diambil", "Rekomendasi kopi", "Lokasinya di mana?"] : ["Order for pickup", "Recommend a coffee", "Where are you?"],
    };
  }

  if (MENU.test(plain)) {
    return {
      reply:
        lang === "id"
          ? "Menu kami ada enam bagian: **Kopi & Espresso**, **Manual Brew** single origin, **Non-Kopi**, **Makanan**, **Pastry**, dan **Biji Kopi** buat dibawa pulang. Harga mulai Rp15.000. Lagi pengen yang mana?"
          : "Our menu has six parts: **Coffee & Espresso**, single-origin **Manual Brew**, **Not Coffee**, **Food**, **Pastry**, and **Beans** to take home. Prices start at Rp15.000. What are you in the mood for?",
      cards: [{ type: "items", ids: ["kopi-susu-sela", "gayo-wine", "croissant-pandan"] }],
      actions: [],
      chips: lang === "id" ? ["Yang manis", "Makanan berat", "Pastry", "Tanpa kafein"] : ["Something sweet", "Proper meals", "Pastry", "Caffeine-free"],
    };
  }

  if (THANKS.test(plain)) {
    return {
      reply: lang === "id" ? "Sama-sama, Kak! Kalau butuh apa-apa lagi, tinggal chat. Selamat menikmati kopinya." : "You're welcome! Message me anytime. Enjoy your coffee.",
      cards: [],
      actions: [],
      chips: defaultChips(lang, true),
    };
  }

  if (GREETING.test(plain)) return greeting(lang, now);

  if (ORDER.test(plain) || /\b(kopi|coffee|ngopi)\b/.test(plain)) {
    return {
      ...recommend("rekomendasi", lang)!,
      reply:
        lang === "id"
          ? "Boleh banget! Ketik aja pesanannya, misalnya \"2 kopi susu es sama 1 croissant pandan\". Kalau masih bingung, ini tiga yang paling sering dipesan: **Kopi Susu Sela**, **Croissant Pandan**, dan **Gayo Wine · Aceh**."
          : 'Sure! Just type your order, like "2 iced kopi susu and 1 croissant pandan". Not sure yet? These three are the most ordered: **Kopi Susu Sela**, **Croissant Pandan** and **Gayo Wine · Aceh**.',
    };
  }

  const affirm = /^\s*(iya|ya|yes|yup|boleh|oke|ok|okay|sure|mau|gas|lanjut)\s*$/.test(plain);
  if (affirm) {
    return {
      reply:
        lang === "id"
          ? "Siap! Tulis aja pesanannya, misalnya \"2 kopi susu es sama 1 croissant pandan\", nanti saya masukin ke keranjang."
          : 'Great! Just type your order, like "2 iced kopi susu and 1 croissant pandan", and I\'ll put it in your cart.',
      cards: [],
      actions: [],
      chips: lang === "id" ? ["Rekomendasi kopi", "Lihat menu"] : ["Recommend a coffee", "Show the menu"],
    };
  }

  return {
    reply:
      lang === "id"
        ? "Hmm, yang itu saya belum yakin, Kak. Saya paling jago soal menu, rekomendasi, jam buka, lokasi, dan bikin pesanan. Coba tanya \"yang seger apa?\" atau ketik pesanannya langsung."
        : "Hmm, I'm not sure about that one. I'm best at the menu, recommendations, hours, location and taking orders. Try \"something refreshing?\" or just type your order.",
    cards: [],
    actions: [],
    chips: defaultChips(lang),
  };
}

export type { Card };
