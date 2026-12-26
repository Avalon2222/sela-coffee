import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { CartProvider } from "@/components/CartProvider";
import { LangProvider } from "@/components/LangProvider";
import { site } from "@/content/site";
import "./globals.css";
import "./chat.css";

const serif = localFont({
  src: [
    { path: "../fonts/fraunces.woff2", style: "normal", weight: "100 900" },
    { path: "../fonts/fraunces-italic.woff2", style: "italic", weight: "100 900" },
  ],
  variable: "--font-serif",
  display: "swap",
});

const sans = localFont({ src: "../fonts/inter.woff2", variable: "--font-sans", weight: "100 900", display: "swap" });

const title = `${site.name} · Kopi Nusantara di Prawirotaman, Yogyakarta`;
const description =
  "Coffee shop dan roastery di rumah Jawa tua, Prawirotaman. Lihat menu, pesan lewat WhatsApp, ambil tanpa antre. Proyek konsep oleh ADFA STONES.";

export const metadata: Metadata = {
  // Demo untuk bisnis fiktif, jadi tidak perlu muncul di mesin pencari.
  robots: { index: false, follow: false },
  metadataBase: new URL(site.url),
  title,
  description,
  applicationName: site.name,
  alternates: { canonical: "/" },
  openGraph: { type: "website", title, description, url: "/", siteName: site.name, locale: "id_ID", alternateLocale: ["en_US"] },
  twitter: { card: "summary_large_image", title, description },
};

export const viewport: Viewport = { themeColor: "#f6efe4", colorScheme: "light" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" className={`${serif.variable} ${sans.variable}`}>
      <body>
        <LangProvider>
          <CartProvider>{children}</CartProvider>
        </LangProvider>
      </body>
    </html>
  );
}
