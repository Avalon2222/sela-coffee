import { CartDrawer, MobileCartBar } from "@/components/CartDrawer";
import { ChatWidget } from "@/components/ChatWidget";
import { DemoBar, Header } from "@/components/Header";
import { Hero, Origins, Signatures } from "@/components/Hero";
import { Menu } from "@/components/Menu";
import { Beans, Faq, Footer, Reviews, Story, Visit } from "@/components/Sections";
import { categories, menu } from "@/content/menu";
import { days, site } from "@/content/site";
import { clock } from "@/lib/format";

/** Structured data so search engines can show hours, address and the menu. */
function jsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "CafeOrCoffeeShop",
    name: site.name,
    url: site.url,
    image: `${site.url}/opengraph-image`,
    servesCuisine: ["Coffee", "Indonesian"],
    priceRange: "Rp15.000–Rp125.000",
    acceptsReservations: true,
    address: {
      "@type": "PostalAddress",
      streetAddress: site.address.street,
      addressLocality: site.address.city,
      addressRegion: site.address.region,
      postalCode: site.address.postal,
      addressCountry: "ID",
    },
    geo: { "@type": "GeoCoordinates", latitude: site.geo.lat, longitude: site.geo.lon },
    openingHoursSpecification: site.hours.map((h, d) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: `https://schema.org/${days.en[d]}`,
      opens: clock(h.open, ":"),
      closes: clock(h.close, ":"),
    })),
    hasMenu: {
      "@type": "Menu",
      hasMenuSection: categories.map((c) => ({
        "@type": "MenuSection",
        name: c.label.id,
        hasMenuItem: menu
          .filter((i) => i.category === c.id)
          .map((i) => ({ "@type": "MenuItem", name: i.name, description: i.desc.id, offers: { "@type": "Offer", price: i.price, priceCurrency: "IDR" } })),
      })),
    },
  };
}

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd()).replace(/</g, "\\u003c") }} />
      <a className="skip" href="#menu">
        Langsung ke menu
      </a>
      <DemoBar />
      <Header />
      <main>
        <Hero />
        <Origins />
        <Signatures />
        <Menu />
        <Story />
        <Beans />
        <Reviews />
        <Visit />
        <Faq />
      </main>
      <Footer />
      <MobileCartBar />
      <ChatWidget />
      <CartDrawer />
    </>
  );
}
