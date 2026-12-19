import type { Text } from "./site.ts";

export type Temp = "hot" | "iced";
export type Grind = "whole" | "espresso" | "filter" | "tubruk";
export type Tag = "best" | "new" | "local" | "vegan";

export type MenuItem = {
  id: string;
  category: CategoryId;
  name: string;
  desc: Text;
  /** Price in rupiah. */
  price: number;
  /** Drinks that can be served hot and/or iced. The first entry is the default. */
  temps?: Temp[];
  /** Whole beans that can be ground to order. */
  grind?: boolean;
  /** Tasting notes for single origins. */
  notes?: Text;
  tags?: Tag[];
  /** Key in lib/images.ts. */
  image?: string;
};

export type CategoryId = "coffee" | "manual" | "non-coffee" | "food" | "pastry" | "beans";

export const categories: { id: CategoryId; label: Text; blurb: Text }[] = [
  {
    id: "coffee",
    label: { id: "Kopi & Espresso", en: "Coffee & Espresso" },
    blurb: { id: "House blend Sela, disangrai sendiri tiap Senin dan Kamis.", en: "Our Sela house blend, roasted in-house every Monday and Thursday." },
  },
  {
    id: "manual",
    label: { id: "Manual Brew", en: "Manual Brew" },
    blurb: { id: "Single origin Nusantara, diseduh V60 atau Kalita sesuai pilihan barista.", en: "Indonesian single origins, brewed on a V60 or Kalita at the barista's call." },
  },
  {
    id: "non-coffee",
    label: { id: "Non-Kopi", en: "Not Coffee" },
    blurb: { id: "Buat yang lagi rehat dari kafein.", en: "For when you are taking a break from caffeine." },
  },
  {
    id: "food",
    label: { id: "Makanan", en: "Food" },
    blurb: { id: "Masakan rumahan, dimasak waktu dipesan.", en: "Home-style plates, cooked to order." },
  },
  {
    id: "pastry",
    label: { id: "Pastry", en: "Pastry" },
    blurb: { id: "Dipanggang tiap pagi. Kalau habis, ya habis.", en: "Baked every morning. When it's gone, it's gone." },
  },
  {
    id: "beans",
    label: { id: "Biji Kopi", en: "Beans" },
    blurb: { id: "Bawa pulang 200 g, digiling sesuai alat seduh di rumah.", en: "Take home 200 g, ground for whatever you brew with." },
  },
];

const both: Temp[] = ["iced", "hot"];

export const menu: MenuItem[] = [
  // Coffee & espresso
  {
    id: "kopi-susu-sela",
    category: "coffee",
    name: "Kopi Susu Sela",
    desc: { id: "Double shot house blend, susu segar, dan gula aren Kulon Progo. Yang paling sering dipesan.", en: "Double shot of house blend, fresh milk and Kulon Progo palm sugar. Our most-ordered cup." },
    price: 24000,
    temps: both,
    tags: ["best", "local"],
  },
  {
    id: "es-kopi-pandan",
    category: "coffee",
    name: "Es Kopi Pandan",
    desc: { id: "Kopi susu dengan sirup pandan bikinan sendiri. Wangi, manisnya pas.", en: "Iced white coffee with house-made pandan syrup. Fragrant, gently sweet." },
    price: 27000,
    temps: ["iced"],
    tags: ["new", "local"],
  },
  {
    id: "kopi-rempah",
    category: "coffee",
    name: "Kopi Rempah",
    desc: { id: "Latte dengan jahe bakar, kayu manis, dan cengkeh. Hangat seperti wedang.", en: "Latte with charred ginger, cinnamon and clove. Warming, like a wedang." },
    price: 30000,
    temps: both,
    tags: ["local"],
  },
  {
    id: "cappuccino",
    category: "coffee",
    name: "Cappuccino",
    desc: { id: "Espresso dan foam susu yang tebal dan halus.", en: "Espresso with thick, silky milk foam." },
    price: 28000,
    temps: ["hot", "iced"],
    image: "cappuccino",
  },
  {
    id: "flat-white",
    category: "coffee",
    name: "Flat White",
    desc: { id: "Ristretto ganda, susu tipis. Rasa kopinya paling terasa.", en: "Double ristretto, thin milk. The coffee does the talking." },
    price: 30000,
    temps: ["hot"],
  },
  {
    id: "americano",
    category: "coffee",
    name: "Americano",
    desc: { id: "Espresso dan air. Bersih dan ringan.", en: "Espresso and water. Clean and light." },
    price: 22000,
    temps: both,
    tags: ["vegan"],
  },
  {
    id: "espresso-tonic",
    category: "coffee",
    name: "Espresso Tonic",
    desc: { id: "Espresso di atas tonic dan es, dengan kulit jeruk. Segar buat siang bolong.", en: "Espresso over tonic and ice with an orange twist. Built for hot afternoons." },
    price: 32000,
    temps: ["iced"],
    tags: ["vegan"],
  },

  // Manual brew
  {
    id: "gayo-wine",
    category: "manual",
    name: "Gayo Wine · Aceh",
    desc: { id: "Proses anaerob 72 jam dari Bener Meriah.", en: "72-hour anaerobic process from Bener Meriah." },
    notes: { id: "anggur merah, kakao, manis panjang", en: "red grape, cacao, long sweetness" },
    price: 35000,
    temps: ["hot", "iced"],
    tags: ["vegan"],
    image: "pourover",
  },
  {
    id: "kintamani",
    category: "manual",
    name: "Kintamani Natural · Bali",
    desc: { id: "Ditanam di antara pohon jeruk di lereng Batur.", en: "Grown between citrus trees on the slopes of Batur." },
    notes: { id: "jeruk, gula aren, teh hitam", en: "orange, palm sugar, black tea" },
    price: 36000,
    temps: ["hot", "iced"],
    tags: ["vegan"],
  },
  {
    id: "toraja",
    category: "manual",
    name: "Toraja Sapan · Sulawesi",
    desc: { id: "Giling basah klasik dari dataran tinggi Sapan.", en: "Classic wet-hulled lot from the Sapan highlands." },
    notes: { id: "rempah, dark chocolate, earthy", en: "spice, dark chocolate, earthy" },
    price: 35000,
    temps: ["hot", "iced"],
    tags: ["vegan"],
  },
  {
    id: "flores",
    category: "manual",
    name: "Flores Bajawa · NTT",
    desc: { id: "Dari kebun di kaki Gunung Inerie.", en: "From farms at the foot of Mount Inerie." },
    notes: { id: "kacang panggang, karamel, body tebal", en: "roasted nut, caramel, full body" },
    price: 34000,
    temps: ["hot", "iced"],
    tags: ["vegan"],
  },

  // Not coffee
  {
    id: "wedang-uwuh",
    category: "non-coffee",
    name: "Wedang Uwuh",
    desc: { id: "Minuman rempah khas Imogiri: secang, jahe, cengkeh, dan kayu manis. Enak panas, segar dingin.", en: "The spiced drink of Imogiri: sappanwood, ginger, clove and cinnamon. Lovely hot, refreshing iced." },
    price: 22000,
    temps: ["hot", "iced"],
    tags: ["local", "vegan"],
  },
  {
    id: "cokelat-sela",
    category: "non-coffee",
    name: "Cokelat Sela",
    desc: { id: "Cokelat 70% dari Gunungkidul dengan susu segar.", en: "70% chocolate from Gunungkidul with fresh milk." },
    price: 28000,
    temps: both,
    tags: ["local"],
  },
  {
    id: "matcha-latte",
    category: "non-coffee",
    name: "Matcha Latte",
    desc: { id: "Matcha grade upacara, dikocok manual.", en: "Ceremonial-grade matcha, whisked by hand." },
    price: 30000,
    temps: both,
  },
  {
    id: "teh-rosella",
    category: "non-coffee",
    name: "Teh Rosella Madu",
    desc: { id: "Rosella kering dan madu hutan. Asam-manis, tanpa kafein.", en: "Dried roselle and wild honey. Tart, sweet, caffeine-free." },
    price: 22000,
    temps: ["iced", "hot"],
  },

  // Food
  {
    id: "nasi-goreng-kampung",
    category: "food",
    name: "Nasi Goreng Kampung",
    desc: { id: "Telur mata sapi, sambal matah, kerupuk. Pedasnya bisa diatur.", en: "Fried egg, sambal matah, crackers. Spice level on request." },
    price: 35000,
    tags: ["best"],
  },
  {
    id: "mie-godog",
    category: "food",
    name: "Mie Godog Jawa",
    desc: { id: "Mie rebus kuah kaldu ayam kampung, dimasak di atas arang.", en: "Javanese noodle soup in free-range chicken broth, cooked over charcoal." },
    price: 32000,
    tags: ["local"],
  },
  {
    id: "sourdough-telur",
    category: "food",
    name: "Sourdough Telur Orak-arik",
    desc: { id: "Sourdough panggang, telur creamy, dan sambal bawang.", en: "Toasted sourdough, creamy scrambled eggs and garlic chili." },
    price: 38000,
  },
  {
    id: "roti-bakar-srikaya",
    category: "food",
    name: "Roti Bakar Srikaya",
    desc: { id: "Roti tebal, mentega, dan selai srikaya pandan.", en: "Thick toast, butter and pandan kaya jam." },
    price: 25000,
  },

  // Pastry
  {
    id: "croissant-pandan",
    category: "pastry",
    name: "Croissant Pandan",
    desc: { id: "Croissant mentega isi custard pandan. Signature kami.", en: "Butter croissant filled with pandan custard. Our signature." },
    price: 28000,
    tags: ["best", "new"],
    image: "croissant",
  },
  {
    id: "butter-croissant",
    category: "pastry",
    name: "Butter Croissant",
    desc: { id: "72 lapis, mentega Prancis.", en: "72 layers, French butter." },
    price: 22000,
  },
  {
    id: "banana-bread",
    category: "pastry",
    name: "Banana Bread Gula Aren",
    desc: { id: "Pisang kepok, gula aren, dan kenari.", en: "Kepok banana, palm sugar and walnut." },
    price: 24000,
    tags: ["vegan"],
  },
  {
    id: "kue-lumpur",
    category: "pastry",
    name: "Kue Lumpur Kentang",
    desc: { id: "Dua potong, lembut dengan kismis.", en: "Two pieces, soft, with raisins." },
    price: 15000,
    tags: ["local"],
  },

  // Beans
  {
    id: "beans-house",
    category: "beans",
    name: "House Blend Sela · 200 g",
    desc: { id: "Blend Gayo dan Flores untuk espresso dan kopi susu di rumah.", en: "Gayo and Flores blend for espresso and white coffee at home." },
    notes: { id: "cokelat susu, karamel, kacang", en: "milk chocolate, caramel, nut" },
    price: 85000,
    grind: true,
    tags: ["best"],
  },
  {
    id: "beans-gayo",
    category: "beans",
    name: "Gayo Wine · 200 g",
    desc: { id: "Anaerob 72 jam, cocok untuk V60.", en: "72-hour anaerobic, made for the V60." },
    notes: { id: "anggur merah, kakao", en: "red grape, cacao" },
    price: 120000,
    grind: true,
  },
  {
    id: "beans-kintamani",
    category: "beans",
    name: "Kintamani Natural · 200 g",
    desc: { id: "Natural process dari lereng Batur.", en: "Natural process from the slopes of Batur." },
    notes: { id: "jeruk, gula aren", en: "orange, palm sugar" },
    price: 125000,
    grind: true,
  },
];

export const tagLabel: Record<Tag, Text> = {
  best: { id: "Favorit", en: "Favourite" },
  new: { id: "Baru", en: "New" },
  local: { id: "Rasa lokal", en: "Local" },
  vegan: { id: "Vegan", en: "Vegan" },
};

export const tempLabel: Record<Temp, Text> = {
  hot: { id: "Panas", en: "Hot" },
  iced: { id: "Es", en: "Iced" },
};

export const grindLabel: Record<Grind, Text> = {
  whole: { id: "Biji utuh", en: "Whole bean" },
  espresso: { id: "Giling espresso", en: "Espresso grind" },
  filter: { id: "Giling V60 / filter", en: "Filter grind" },
  tubruk: { id: "Giling tubruk", en: "Tubruk grind" },
};

export const grinds: Grind[] = ["whole", "filter", "espresso", "tubruk"];

export function findItem(id: string): MenuItem | undefined {
  return menu.find((item) => item.id === id);
}
