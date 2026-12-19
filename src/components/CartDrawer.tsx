"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { findItem } from "@/content/menu";
import { clock, rupiah } from "@/lib/format";
import { openStatus, pickupSlots } from "@/lib/hours";
import { lineLabel, lineTotal, missingFields, orderCode, whatsappLink, whatsappMessage, type Checkout, type OrderType, type Payment } from "@/lib/order";
import { useCart } from "./CartProvider";
import { Icon } from "./Icon";
import { useLang } from "./LangProvider";

const DETAILS_KEY = "sela-checkout";

export function CartDrawer() {
  const { t, lang } = useLang();
  const { lines, total, count, open, setOpen, setQty, clear } = useCart();
  const [checkout, setCheckout] = useState<Checkout>({ name: "", type: "pickup", time: null, payment: "qris" });
  const [slotValue, setSlotValue] = useState("asap");
  const [step, setStep] = useState<"cart" | "preview">("cart");
  const [showErrors, setShowErrors] = useState(false);
  const [code, setCode] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);

  // Remember name/address between visits, like a returning customer would expect.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(DETAILS_KEY) ?? "{}");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- restoring saved details after hydration
      setCheckout((c) => ({ ...c, name: saved.name ?? "", address: saved.address ?? "" }));
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    document.body.classList.add("no-scroll");
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      if (e.key === "Tab" && panel.current) {
        const f = panel.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input, select, textarea");
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.classList.remove("no-scroll");
      document.removeEventListener("keydown", onKey);
      prev?.focus();
    };
  }, [open, setOpen]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- go back to the cart whenever the drawer reopens
    if (!open) setStep("cart");
  }, [open]);

  // Slots are computed when the drawer opens so they follow the clock.
  const { slots, closedNow } = useMemo(() => {
    void open;
    const status = openStatus();
    return { slots: pickupSlots(), closedNow: !status.open };
  }, [open]);

  const missing = missingFields(lines, checkout);
  const update = (patch: Partial<Checkout>) => setCheckout((c) => ({ ...c, ...patch }));

  const onSlot = (value: string) => {
    setSlotValue(value);
    if (value === "asap") update({ time: null, nextDay: false });
    else {
      const [m, nd] = value.split("|");
      update({ time: Number(m), nextDay: nd === "1" });
    }
  };

  const toPreview = () => {
    if (missing.length) {
      setShowErrors(true);
      return;
    }
    localStorage.setItem(DETAILS_KEY, JSON.stringify({ name: checkout.name, address: checkout.address ?? "" }));
    setCode(orderCode());
    setStep("preview");
  };

  const message = step === "preview" ? whatsappMessage(lines, checkout, lang, code) : "";
  const types: OrderType[] = ["pickup", "dinein", "delivery"];
  const pays: Payment[] = ["qris", "cash", "transfer"];
  const timeLabel = checkout.type === "delivery" ? t.deliveryTime : t.pickupTime;

  return (
    <div className={`drawer-root ${open ? "is-open" : ""}`} aria-hidden={!open}>
      <div className="drawer-scrim" onClick={() => setOpen(false)} />
      <div className="drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title" ref={panel} inert={!open}>
        <div className="drawer-head">
          <h2 id="cart-title">{step === "cart" ? t.cartTitle : t.sent}</h2>
          <button type="button" className="icon-btn" onClick={() => setOpen(false)} aria-label={t.close} ref={closeBtn}>
            <Icon name="close" />
          </button>
        </div>

        {!lines.length ? (
          <div className="drawer-empty">
            <div className="empty-cup" aria-hidden="true">
              ☕
            </div>
            <p>{t.cartEmpty}</p>
            <p className="muted">{t.cartEmptyHint}</p>
            <a className="btn btn-primary" href="#menu" onClick={() => setOpen(false)}>
              {t.browse}
            </a>
          </div>
        ) : step === "cart" ? (
          <>
            <div className="drawer-body">
              <ul className="lines">
                {lines.map((line) => (
                  <li key={line.key} className="line">
                    <div className="line-info">
                      <p className="line-name">{lineLabel(line, lang)}</p>
                      <p className="line-price">{rupiah(findItem(line.id)?.price ?? 0)}</p>
                    </div>
                    <div className="qty">
                      <button type="button" onClick={() => setQty(line.key, line.qty - 1)} aria-label={`${line.qty === 1 ? t.remove : t.less} ${lineLabel(line, lang)}`}>
                        <Icon name={line.qty === 1 ? "trash" : "minus"} size={15} />
                      </button>
                      <span aria-live="polite">{line.qty}</span>
                      <button type="button" onClick={() => setQty(line.key, line.qty + 1)} aria-label={`${t.more} ${lineLabel(line, lang)}`}>
                        <Icon name="plus" size={15} />
                      </button>
                    </div>
                    <p className="line-total">{rupiah(lineTotal(line))}</p>
                  </li>
                ))}
              </ul>
              <button type="button" className="link-btn" onClick={clear}>
                {t.clear}
              </button>

              <form className="checkout" onSubmit={(e) => (e.preventDefault(), toPreview())} noValidate>
                <label className="field">
                  <span>{t.yourName}</span>
                  <input
                    value={checkout.name}
                    onChange={(e) => update({ name: e.target.value })}
                    placeholder={t.namePh}
                    autoComplete="given-name"
                    aria-invalid={showErrors && missing.includes("name")}
                    maxLength={40}
                  />
                  {showErrors && missing.includes("name") ? <em className="error">{t.needName}</em> : null}
                </label>

                <fieldset className="field">
                  <legend>{t.orderType}</legend>
                  <div className="seg seg-wide">
                    {types.map((ty) => (
                      <button key={ty} type="button" aria-pressed={checkout.type === ty} onClick={() => update({ type: ty })}>
                        {t.types[ty]}
                      </button>
                    ))}
                  </div>
                </fieldset>

                {checkout.type === "dinein" ? (
                  <label className="field">
                    <span>{t.table}</span>
                    <input value={checkout.table ?? ""} onChange={(e) => update({ table: e.target.value })} placeholder={t.tablePh} inputMode="numeric" maxLength={4} />
                  </label>
                ) : (
                  <label className="field">
                    <span>{timeLabel}</span>
                    <span className="select-wrap">
                      <select value={slotValue} onChange={(e) => onSlot(e.target.value)}>
                        {!closedNow ? <option value="asap">{t.asap}</option> : null}
                        {slots.map((s) => (
                          <option key={`${s.minutes}|${s.nextDay}`} value={`${s.minutes}|${s.nextDay ? 1 : 0}`}>
                            {s.nextDay ? `${t.tomorrow} ` : ""}
                            {clock(s.minutes)}
                          </option>
                        ))}
                      </select>
                      <Icon name="chevron" size={14} />
                    </span>
                    {closedNow ? <em className="hint">{t.preorder}</em> : null}
                  </label>
                )}

                {checkout.type === "delivery" ? (
                  <label className="field">
                    <span>{t.deliveryAddress}</span>
                    <textarea
                      rows={2}
                      value={checkout.address ?? ""}
                      onChange={(e) => update({ address: e.target.value })}
                      placeholder={t.addressPh}
                      autoComplete="street-address"
                      aria-invalid={showErrors && missing.includes("address")}
                      maxLength={200}
                    />
                    {showErrors && missing.includes("address") ? <em className="error">{t.needAddress}</em> : <em className="hint">{t.deliveryInfo}</em>}
                  </label>
                ) : null}

                <fieldset className="field">
                  <legend>{t.payment}</legend>
                  <div className="seg seg-wide">
                    {pays.map((p) => (
                      <button key={p} type="button" aria-pressed={checkout.payment === p} onClick={() => update({ payment: p })}>
                        {t.pays[p]}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <label className="field">
                  <span>{t.note}</span>
                  <input value={checkout.note ?? ""} onChange={(e) => update({ note: e.target.value })} placeholder={t.notePh} maxLength={120} />
                </label>
                <button type="submit" hidden />
              </form>
            </div>
            <div className="drawer-foot">
              <div className="sum">
                <span>
                  {t.subtotal} · {count} {t.items}
                </span>
                <b>{rupiah(total)}</b>
              </div>
              <button type="button" className="btn btn-wa btn-block" onClick={toPreview}>
                <Icon name="wa" />
                {t.send}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="drawer-body">
              <p className="muted small">{t.preview}</p>
              <div className="wa-bubble">
                <pre>{message}</pre>
                <span className="wa-time">{clock(new Date().getHours() * 60 + new Date().getMinutes(), ":")} ✓✓</span>
              </div>
              <p className="demo-note">
                <span className="demo-tag">{t.demo}</span> {t.previewHint}
              </p>
            </div>
            <div className="drawer-foot">
              <a className="btn btn-wa btn-block" href={whatsappLink(message)} target="_blank" rel="noopener">
                <Icon name="wa" />
                {t.openWa}
              </a>
              <button type="button" className="btn btn-ghost btn-block" onClick={() => setStep("cart")}>
                {t.back}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function MobileCartBar() {
  const { t } = useLang();
  const { count, total, setOpen, open } = useCart();
  if (!count || open) return null;
  return (
    <button type="button" className="mobile-bar" onClick={() => setOpen(true)}>
      <span className="mobile-bar-count">{count}</span>
      <span>{t.viewCart}</span>
      <b>{rupiah(total)}</b>
    </button>
  );
}
