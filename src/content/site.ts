/**
 * Everything about the café that is not the menu: name, address, hours and contact.
 * Sela Coffee & Roastery is a fictional business built as a concept project.
 */

export type Lang = "id" | "en";
export type Text = Record<Lang, string>;

export const site = {
  name: "Sela Coffee & Roastery",
  shortName: "Sela",
  url: "https://sela-coffee-roastery.vercel.app",
  tagline: {
    id: "Kopi yang diseduh pelan-pelan, di rumah Jawa tua di Prawirotaman.",
    en: "Slow-brewed coffee in an old Javanese house in Prawirotaman.",
  } satisfies Text,
  address: {
    street: "Jl. Prawirotaman II No. 17",
    area: "Brontokusuman, Mergangsan",
    city: "Yogyakarta",
    postal: "55153",
    region: "DI Yogyakarta",
  },
  geo: { lat: -7.8197, lon: 110.3695 },
  /**
   * WhatsApp number in international format without "+", e.g. "6281234567890".
   * Left empty on purpose: this is a demo, so the order opens WhatsApp's contact picker
   * instead of messaging a real person. A real café puts its business number here.
   */
  whatsapp: "",
  /** Hours in Asia/Jakarta time. Index 0 = Sunday. Minutes since midnight. */
  hours: [
    { open: 8 * 60, close: 22 * 60 },
    { open: 7 * 60, close: 22 * 60 },
    { open: 7 * 60, close: 22 * 60 },
    { open: 7 * 60, close: 22 * 60 },
    { open: 7 * 60, close: 22 * 60 },
    { open: 7 * 60, close: 23 * 60 },
    { open: 7 * 60, close: 23 * 60 },
  ] as { open: number; close: number }[],
  /** Last order is taken this many minutes before closing. */
  lastOrder: 30,
  /** Delivery radius in km, handled by the café's own courier or a ride-hailing app. */
  deliveryKm: 5,
  agency: {
    name: "ADFA STONES",
    url: "https://adfa-stones.vercel.app",
  },
};

export const days: Record<Lang, string[]> = {
  id: ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"],
  en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
};

export function mapsLink(): string {
  const { lat, lon } = site.geo;
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`;
}

export function mapEmbed(): string {
  const { lat, lon } = site.geo;
  const d = 0.006;
  const bbox = [lon - d, lat - d * 0.6, lon + d, lat + d * 0.6].map((n) => n.toFixed(4)).join("%2C");
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat}%2C${lon}`;
}
