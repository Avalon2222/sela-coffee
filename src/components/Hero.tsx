"use client";

import Image from "next/image";
import { images } from "@/lib/images";
import { rupiah } from "@/lib/format";
import { findItem } from "@/content/menu";
import { useCart } from "./CartProvider";
import { Icon } from "./Icon";
import { useLang } from "./LangProvider";
import { OpenBadge } from "./OpenBadge";

export function Hero() {
  const { t } = useLang();
  const { add } = useCart();
  const signature = findItem("kopi-susu-sela");

  return (
    <section className="hero" id="top">
      <div className="wrap hero-grid">
        <div className="hero-copy">
          <OpenBadge />
          <p className="kicker">{t.heroKicker}</p>
          <h1>
            <span>{t.heroTitle[0]}</span>
            <span>
              <em>{t.heroTitle[1]}</em> {t.heroTitle[2]}
            </span>
          </h1>
          <p className="lead">{t.heroLead}</p>
          <div className="hero-cta">
            <a className="btn btn-primary" href="#menu">
              {t.heroOrder}
              <Icon name="arrow" />
            </a>
            <a className="btn btn-ghost" href="#visit">
              <Icon name="pin" />
              {t.heroVisit}
            </a>
          </div>
          <dl className="hero-stats">
            {t.stats.map((s) => (
              <div key={s.label}>
                <dt>{s.label}</dt>
                <dd>{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="hero-visual">
          <div className="hero-photo">
            <Image src={images.corner} alt="" priority sizes="(min-width: 960px) 520px, 100vw" placeholder="blur" />
          </div>
          <div className="hero-card">
            <div className="hero-card-photo">
              <Image src={images.cappuccino} alt="" sizes="72px" />
            </div>
            <div>
              <p className="hero-card-title">{t.heroCardTitle}</p>
              <p className="hero-card-sub">
                {t.heroCardSub} · {signature ? rupiah(signature.price) : ""}
              </p>
            </div>
            <button type="button" className="icon-btn" onClick={() => add("kopi-susu-sela", { temp: "iced" })} aria-label={`${t.add} ${t.heroCardTitle}`}>
              <Icon name="plus" />
            </button>
          </div>
          <svg className="hero-stamp" viewBox="0 0 120 120" aria-hidden="true">
            <defs>
              <path id="stamp-circle" d="M60 60m-44 0a44 44 0 1 1 88 0a44 44 0 1 1-88 0" />
            </defs>
            <circle className="stamp-bg" cx="60" cy="60" r="58" />
            <text>
              <textPath href="#stamp-circle" textLength="272" lengthAdjust="spacing">ROASTED IN JOGJA · SINCE 2021 ·</textPath>
            </text>
            <circle cx="60" cy="60" r="6" />
          </svg>
        </div>
      </div>
    </section>
  );
}

export function Origins() {
  const { t } = useLang();
  const origins = ["Gayo, Aceh", "Kintamani, Bali", "Toraja, Sulawesi", "Bajawa, Flores", "Preanger, Jawa Barat", "Ijen, Jawa Timur"];
  const row = (hidden: boolean) => (
    <ul aria-hidden={hidden || undefined}>
      {origins.map((o) => (
        <li key={o}>
          <span className="dot" aria-hidden="true">
            ✦
          </span>
          {o}
        </li>
      ))}
    </ul>
  );
  return (
    <div className="origins" aria-label={t.originsLabel}>
      <p className="sr">{t.originsLabel}</p>
      <div className="origins-track">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}

export function Signatures() {
  const { t, lang } = useLang();
  const { add } = useCart();
  const pics: Record<string, keyof typeof images> = { cappuccino: "cappuccino", "gayo-wine": "pourover", "croissant-pandan": "croissant" };

  return (
    <section className="section signatures" aria-labelledby="sig-title">
      <div className="wrap">
        <div className="section-head">
          <p className="kicker">{t.sigKicker}</p>
          <h2 id="sig-title">{t.sigTitle}</h2>
        </div>
        <div className="sig-grid">
          {t.sigCards.map((card, i) => {
            const item = findItem(card.item);
            if (!item) return null;
            return (
              <article className="sig-card" key={card.item}>
                <div className="sig-photo">
                  <Image src={images[pics[card.item]]} alt={card.title} sizes="(min-width: 960px) 380px, 100vw" placeholder="blur" />
                  <span className="sig-num">0{i + 1}</span>
                </div>
                <div className="sig-body">
                  <h3>{card.title}</h3>
                  <p>{card.text}</p>
                  <div className="sig-foot">
                    <span className="price">{rupiah(item.price)}</span>
                    <button type="button" className="btn btn-small" onClick={() => add(item.id, item.temps ? { temp: item.temps[0] } : {})}>
                      <Icon name="plus" size={16} />
                      {t.add}
                    </button>
                  </div>
                </div>
                <span className="sr">{item.desc[lang]}</span>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
