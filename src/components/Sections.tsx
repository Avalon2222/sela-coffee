"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { menu } from "@/content/menu";
import { days, mapEmbed, mapsLink, site } from "@/content/site";
import { clock } from "@/lib/format";
import { images } from "@/lib/images";
import { jakartaNow } from "@/lib/hours";
import { whatsappLink } from "@/lib/order";
import { Icon } from "./Icon";
import { useLang } from "./LangProvider";
import { ItemCard } from "./Menu";
import { BeanMark, Logo } from "./Logo";

export function Story() {
  const { t, lang } = useLang();
  return (
    <section className="section story" id="story" aria-labelledby="story-title">
      <div className="wrap story-grid">
        <div className="story-photo">
          <Image src={images.roaster} alt="" sizes="(min-width: 960px) 480px, 100vw" placeholder="blur" />
          <span className="story-caption">
            <Icon name="flame" size={16} /> {t.roasting}: {days[lang][1]} & {days[lang][4]}
          </span>
        </div>
        <div className="story-copy">
          <p className="kicker">{t.storyKicker}</p>
          <h2 id="story-title">{t.storyTitle}</h2>
          {t.storyBody.map((p) => (
            <p key={p.slice(0, 20)}>{p}</p>
          ))}
          <dl className="facts">
            {t.storyFacts.map((f) => (
              <div key={f.label}>
                <dd>{f.value}</dd>
                <dt>{f.label}</dt>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}

export function Beans() {
  const { t } = useLang();
  const beans = menu.filter((i) => i.category === "beans");
  return (
    <section className="section beans" aria-labelledby="beans-title">
      <div className="wrap">
        <div className="section-head menu-head">
          <div>
            <p className="kicker">{t.beansKicker}</p>
            <h2 id="beans-title">{t.beansTitle}</h2>
          </div>
          <p className="lead">{t.beansLead}</p>
        </div>
        <div className="beans-grid">
          {beans.map((item, i) => (
            <div className={`bean-card bean-${i}`} key={item.id}>
              <div className="bean-bag" aria-hidden="true">
                <BeanMark size={30} />
                <span>{item.name.split(" · ")[0]}</span>
              </div>
              <ItemCard item={item} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Reviews() {
  const { t } = useLang();
  return (
    <section className="section reviews" aria-labelledby="reviews-title">
      <div className="wrap">
        <div className="section-head">
          <p className="kicker">{t.reviewsKicker}</p>
          <h2 id="reviews-title">{t.reviewsTitle}</h2>
        </div>
        <div className="review-grid">
          {t.reviews.map((r) => (
            <figure className="review" key={r.name}>
              <div className="stars" aria-hidden="true">
                ★★★★★
              </div>
              <blockquote>{r.text}</blockquote>
              <figcaption>
                <span className="avatar" aria-hidden="true">
                  {r.name[0]}
                </span>
                <span>
                  <b>{r.name}</b>
                  <small>{r.meta}</small>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
        <p className="fine">{t.reviewsNote}</p>
      </div>
    </section>
  );
}

export function Visit() {
  const { t, lang } = useLang();
  const [today, setToday] = useState<number | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- today's row depends on the visitor's clock
    setToday(jakartaNow().day);
  }, []);
  const order = [1, 2, 3, 4, 5, 6, 0];
  const hi = lang === "id" ? "Halo Sela, saya mau tanya." : "Hi Sela, I have a question.";

  return (
    <section className="section visit" id="visit" aria-labelledby="visit-title">
      <div className="wrap visit-grid">
        <div className="visit-copy">
          <p className="kicker">{t.visitKicker}</p>
          <h2 id="visit-title">{t.visitTitle}</h2>

          <div className="visit-block">
            <h3>
              <Icon name="pin" size={17} /> {t.address}
            </h3>
            <address>
              {site.address.street}
              <br />
              {site.address.area}, {site.address.city} {site.address.postal}
            </address>
          </div>

          <div className="visit-block">
            <h3>
              <Icon name="clock" size={17} /> {t.hours}
            </h3>
            <table className="hours">
              <tbody>
                {order.map((d) => (
                  <tr key={d} className={d === today ? "is-today" : ""}>
                    <th scope="row">
                      {days[lang][d]}
                      {d === today ? <span className="today-tag">{t.today}</span> : null}
                    </th>
                    <td>
                      {clock(site.hours[d].open)}–{clock(site.hours[d].close)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="visit-block">
            <h3>{t.facilities}</h3>
            <ul className="facilities">
              {t.facilityList.map((f) => (
                <li key={f}>
                  <Icon name="check" size={15} /> {f}
                </li>
              ))}
            </ul>
          </div>

          <div className="visit-cta">
            <a className="btn btn-primary" href={mapsLink()} target="_blank" rel="noopener">
              <Icon name="pin" />
              {t.directions}
            </a>
            <a className="btn btn-ghost" href={whatsappLink(hi)} target="_blank" rel="noopener">
              <Icon name="wa" />
              {t.chatUs}
            </a>
          </div>
        </div>
        <div className="map-card">
          <iframe title={t.mapTitle} src={mapEmbed()} loading="lazy" referrerPolicy="no-referrer" />
          <div className="map-photo">
            <Image src={images.pourover} alt="" sizes="200px" />
          </div>
        </div>
      </div>
    </section>
  );
}

export function Faq() {
  const { t } = useLang();
  return (
    <section className="section faq" id="faq" aria-labelledby="faq-title">
      <div className="wrap faq-grid">
        <div className="section-head">
          <p className="kicker">{t.faqKicker}</p>
          <h2 id="faq-title">{t.faqTitle}</h2>
        </div>
        <div className="faq-list">
          {t.faq.map((f, i) => (
            <details key={f.q} open={i === 0}>
              <summary>
                {f.q}
                <Icon name="plus" size={18} />
              </summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  const { t } = useLang();
  return (
    <footer className="footer">
      <div className="wrap footer-grid">
        <div>
          <Logo />
          <p>{t.footerAbout}</p>
        </div>
        <div>
          <p className="footer-label">{t.address}</p>
          <p>
            {site.address.street}
            <br />
            {site.address.area}, {site.address.city}
          </p>
        </div>
        <nav aria-label="Footer">
          <p className="footer-label">{t.nav.menu}</p>
          <p className="footer-links">
            <a href="#menu">{t.nav.menu}</a>
            <a href="#story">{t.nav.story}</a>
            <a href="#visit">{t.nav.visit}</a>
            <a href="#faq">{t.nav.faq}</a>
          </p>
        </nav>
      </div>
      <div className="wrap footer-bottom">
        <p>
          {t.footerConcept}{" "}
          <a href={`${site.agency.url}/?ref=sela-coffee`} target="_blank" rel="noopener">
            {site.agency.name}
          </a>
          . {t.footerRights}
        </p>
        <p suppressHydrationWarning>© {new Date().getFullYear()} Sela Coffee & Roastery</p>
      </div>
    </footer>
  );
}
