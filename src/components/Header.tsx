"use client";

import { useEffect, useState } from "react";
import { site } from "@/content/site";
import { rupiah } from "@/lib/format";
import { useCart } from "./CartProvider";
import { Icon } from "./Icon";
import { useLang } from "./LangProvider";
import { Logo } from "./Logo";

export function DemoBar() {
  const { t } = useLang();
  return (
    <div className="demo-bar" role="note">
      <div className="wrap demo-inner">
        <span className="demo-tag">{t.demo}</span>
        <span className="demo-text">{t.demoText}</span>
        <a href={`${site.agency.url}/?ref=sela-coffee`} target="_blank" rel="noopener">
          <span className="demo-cta">{t.demoCta}</span> <b>{site.agency.name}</b>
          <Icon name="arrow-up" size={14} />
        </a>
      </div>
    </div>
  );
}

export function Header() {
  const { t, lang, setLang } = useLang();
  const { count, total, setOpen } = useCart();
  const [scrolled, setScrolled] = useState(false);
  const [bump, setBump] = useState(false);
  const { lastAdded } = useCart();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!lastAdded) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- short animation when something is added
    setBump(true);
    const id = setTimeout(() => setBump(false), 450);
    return () => clearTimeout(id);
  }, [lastAdded]);

  return (
    <header className={`header ${scrolled ? "is-scrolled" : ""}`}>
      <div className="wrap header-inner">
        <a href="#top" className="brand" aria-label={site.name}>
          <Logo />
        </a>
        <nav className="nav" aria-label="Main">
          <a href="#menu">{t.nav.menu}</a>
          <a href="#story">{t.nav.story}</a>
          <a href="#visit">{t.nav.visit}</a>
          <a href="#faq">{t.nav.faq}</a>
        </nav>
        <div className="header-actions">
          <div className="lang" role="group" aria-label={t.lang}>
            {(["id", "en"] as const).map((l) => (
              <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)}>
                {l === "id" ? "ID" : "EN"}
              </button>
            ))}
          </div>
          <button type="button" className={`cart-btn ${bump ? "bump" : ""}`} onClick={() => setOpen(true)} aria-label={`${t.cart}, ${count} ${t.items}`}>
            <Icon name="bag" />
            <span className="cart-btn-total">{count ? rupiah(total) : t.cart}</span>
            {count ? <span className="cart-count">{count}</span> : null}
          </button>
        </div>
      </div>
    </header>
  );
}
