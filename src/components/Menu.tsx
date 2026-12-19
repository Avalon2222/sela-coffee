"use client";

import { useId, useMemo, useState } from "react";
import { categories, grindLabel, grinds, menu, tagLabel, tempLabel, type CategoryId, type Grind, type MenuItem, type Temp } from "@/content/menu";
import { rupiah } from "@/lib/format";
import { useCart } from "./CartProvider";
import { Icon } from "./Icon";
import { useLang } from "./LangProvider";

function normalise(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function ItemCard({ item }: { item: MenuItem }) {
  const { t, lang } = useLang();
  const { add } = useCart();
  const [temp, setTemp] = useState<Temp | undefined>(item.temps?.[0]);
  const [grind, setGrind] = useState<Grind | undefined>(item.grind ? "whole" : undefined);
  const [done, setDone] = useState(false);
  const groupId = useId();

  const onAdd = () => {
    add(item.id, { temp, grind });
    setDone(true);
    setTimeout(() => setDone(false), 1200);
  };

  return (
    <article className="item">
      <div className="item-main">
        <div className="item-head">
          <h3>{item.name}</h3>
          <span className="item-leader" aria-hidden="true" />
          <span className="price">{rupiah(item.price)}</span>
        </div>
        <p className="item-desc">{item.desc[lang]}</p>
        {item.notes ? (
          <p className="item-notes">
            <b>{t.notes}</b> {item.notes[lang]}
          </p>
        ) : null}
        {item.tags?.length ? (
          <ul className="item-tags">
            {item.tags.map((tag) => (
              <li key={tag} className={`tag tag-${tag}`}>
                {tagLabel[tag][lang]}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <div className="item-actions">
        {item.temps && item.temps.length > 1 ? (
          <div className="seg" role="radiogroup" aria-label={t.chooseTemp}>
            {item.temps.map((tp) => (
              <button key={tp} type="button" role="radio" aria-checked={temp === tp} onClick={() => setTemp(tp)}>
                {tempLabel[tp][lang]}
              </button>
            ))}
          </div>
        ) : item.temps ? (
          <span className="seg-single">{tempLabel[item.temps[0]][lang]}</span>
        ) : null}
        {item.grind ? (
          <label className="select-wrap" htmlFor={`${groupId}-grind`}>
            <span className="sr">{t.chooseGrind}</span>
            <select id={`${groupId}-grind`} value={grind} onChange={(e) => setGrind(e.target.value as Grind)}>
              {grinds.map((g) => (
                <option key={g} value={g}>
                  {grindLabel[g][lang]}
                </option>
              ))}
            </select>
            <Icon name="chevron" size={14} />
          </label>
        ) : null}
        <button type="button" className={`add-btn ${done ? "is-done" : ""}`} onClick={onAdd} aria-label={`${t.add} ${item.name}`}>
          <Icon name={done ? "check" : "plus"} size={16} />
          <span>{done ? t.added : t.add}</span>
        </button>
      </div>
    </article>
  );
}

export function Menu() {
  const { t, lang } = useLang();
  const [active, setActive] = useState<CategoryId | "all">("all");
  const [query, setQuery] = useState("");
  const cats = categories.filter((c) => c.id !== "beans");

  const results = useMemo(() => {
    const q = normalise(query.trim());
    return menu.filter((item) => {
      if (item.category === "beans") return false;
      if (active !== "all" && item.category !== active) return false;
      if (!q) return true;
      return normalise(`${item.name} ${item.desc.id} ${item.desc.en} ${item.notes?.id ?? ""} ${item.notes?.en ?? ""}`).includes(q);
    });
  }, [active, query]);

  /** Switching category from far down the list jumps back to the top of the results. */
  const pick = (id: CategoryId | "all") => {
    setActive(id);
    const list = document.getElementById("menu-list");
    if (list && list.getBoundingClientRect().top < 0) list.scrollIntoView({ block: "start" });
  };

  const grouped = cats.map((c) => ({ ...c, items: results.filter((i) => i.category === c.id) })).filter((c) => c.items.length);

  return (
    <section className="section menu" id="menu" aria-labelledby="menu-title">
      <div className="wrap">
        <div className="section-head menu-head">
          <div>
            <p className="kicker">{t.menuKicker}</p>
            <h2 id="menu-title">{t.menuTitle}</h2>
          </div>
          <p className="lead">{t.menuLead}</p>
        </div>

        <div className="menu-tools">
          <label className="search">
            <Icon name="search" size={17} />
            <span className="sr">{t.searchLabel}</span>
            <input type="search" placeholder={t.search} value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
          <div className="chips" role="tablist" aria-label={t.menuKicker}>
            <button type="button" role="tab" aria-selected={active === "all"} onClick={() => pick("all")}>
              {t.all}
            </button>
            {cats.map((c) => (
              <button key={c.id} type="button" role="tab" aria-selected={active === c.id} onClick={() => pick(c.id)}>
                {c.label[lang]}
              </button>
            ))}
          </div>
        </div>

        <div className="menu-groups" id="menu-list">
          {grouped.length ? (
            grouped.map((group) => (
              <div className="menu-group" key={group.id}>
                <div className="group-head">
                  <h3>{group.label[lang]}</h3>
                  <p>{group.blurb[lang]}</p>
                </div>
                <div className="items">
                  {group.items.map((item) => (
                    <ItemCard key={item.id} item={item} />
                  ))}
                </div>
              </div>
            ))
          ) : (
            <p className="empty">{t.noResults}</p>
          )}
        </div>
      </div>
    </section>
  );
}
