"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { chatCopy, type ChatCopy } from "@/content/chat";
import { findItem, tempLabel, type CategoryId } from "@/content/menu";
import { days, mapsLink, site, type Lang } from "@/content/site";
import { quickReply } from "@/lib/chat/quick";
import type { Action, AddLine, Card, ChatReply } from "@/lib/chat/types";
import { clock, rupiah } from "@/lib/format";
import { jakartaNow, openStatus } from "@/lib/hours";
import { images } from "@/lib/images";
import { useCart } from "./CartProvider";
import { Icon } from "./Icon";
import { useLang } from "./LangProvider";

type Message = { id: string; role: "user" | "assistant"; content: string; cards?: Card[]; memo?: string; fresh?: boolean };

const STORE = "sela-chat";
const SEEN = "sela-chat-seen";
const MAX_SENT = 12;
const MAX_KEPT = 40;

let counter = 0;
const newId = () => `${Date.now().toString(36)}${(counter++).toString(36)}`;

/* ---------- small pieces ---------- */

/** The launcher's mark: a cup with steam that keeps rising. */
function CupMark({ size = 30 }: { size?: number }) {
  return (
    <svg className="cup-mark" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <g className="cup-steam" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M14 13c-2-2.4 2-4.2 0-7" />
        <path d="M20 13c-2-2.4 2-4.2 0-7" />
        <path d="M26 13c-2-2.4 2-4.2 0-7" />
      </g>
      <path d="M8 17h24v6.5A10.5 10.5 0 0 1 21.5 34h-3A10.5 10.5 0 0 1 8 23.5V17Z" fill="currentColor" />
      <path d="M32 19h1.6a3.6 3.6 0 0 1 0 7.2H31" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M13.5 22.5c2.2 1.6 5.6 2 8.4.6" fill="none" stroke="var(--cup-crema, #b8692f)" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

const glyphs: Record<string, string> = {
  spark: "M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6",
  leaf: "M5 19c0-8 6-14 15-14 0 9-6 15-14 15M5 19c3-4 6-6 10-8",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-13v4.5l3 2",
  pin: "M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Zm0-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
  reset: "M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5",
  send: "M12 19V5M6 11l6-6 6 6",
};

function Glyph({ name, size = 18 }: { name: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={glyphs[name]} />
    </svg>
  );
}

/** Paragraphs, "- " lists and **bold**. Nothing else is interpreted. */
function inline(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let last = 0;
  let key = 0;
  for (const match of text.matchAll(/\*\*([^*]+)\*\*/g)) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    nodes.push(<strong key={key++}>{match[1]}</strong>);
    last = match.index + match[0].length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

function Markdown({ text }: { text: string }) {
  const blocks: ReactNode[] = [];
  let list: string[] = [];
  let paragraph: string[] = [];
  let key = 0;
  const flush = () => {
    if (paragraph.length) blocks.push(<p key={key++}>{inline(paragraph.join(" "))}</p>);
    if (list.length)
      blocks.push(
        <ul key={key++}>
          {list.map((item, index) => (
            <li key={index}>{inline(item)}</li>
          ))}
        </ul>,
      );
    paragraph = [];
    list = [];
  };
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    const bullet = line.match(/^(?:[-*•]|\d+[.)])\s+(.*)$/);
    if (bullet) {
      if (paragraph.length) flush();
      list.push(bullet[1]!);
    } else if (!line) flush();
    else {
      if (list.length) flush();
      paragraph.push(line.replace(/^#{1,6}\s+/, ""));
    }
  }
  flush();
  return <>{blocks}</>;
}

/** Reveals a fresh answer a few words at a time, like someone typing. */
function Typewriter({ text, onDone }: { text: string; onDone: () => void }) {
  const [shown, setShown] = useState(0);
  const words = text.split(/(\s+)/);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onDone();
      return;
    }
    let index = 0;
    const timer = window.setInterval(() => {
      index += 2;
      setShown(index);
      if (index >= words.length) {
        window.clearInterval(timer);
        onDone();
      }
    }, 28);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once per message
  }, []);
  const partial = words.slice(0, shown).join("");
  // Close an open ** so half-typed bold does not flash raw asterisks.
  const balanced = (partial.match(/\*\*/g)?.length ?? 0) % 2 ? `${partial}**` : partial;
  return <Markdown text={balanced} />;
}

const tileIcon: Record<CategoryId, string> = {
  coffee: "M6 9h11v4a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5V9Zm11 1h1.5a2 2 0 0 1 0 4H17M9 3.5c-.8 1 .8 1.8 0 3M12 3.5c-.8 1 .8 1.8 0 3",
  manual: "M5 6h14l-5 7v4h-4v-4L5 6Zm3 14h8",
  "non-coffee": "M7 4h10l-1.4 16H8.4L7 4Zm.4 5h9.2M14 4l2-2",
  food: "M4 12h16a8 8 0 0 1-16 0Zm4-5c0-1.5 1.5-1.5 1.5-3M12 7c0-1.5 1.5-1.5 1.5-3",
  pastry: "M4 15c2-6 14-6 16 0-2 3-14 3-16 0Zm5-4.5 1.5 5M15 10.5 13.5 15.5M12 9.5v6",
  beans: "M7 4h10l1 4v11a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V8l1-4Zm-1 4h12M12 12.5c-1.5 1 -1.5 3 0 4",
};

function ItemTile({ id }: { id: string }) {
  const item = findItem(id)!;
  const photo = item.image ? images[item.image] : undefined;
  if (photo) return <Image src={photo} alt="" width={160} height={120} sizes="160px" className="cw-item-photo" />;
  return (
    <span className={`cw-item-art cat-${item.category}`} aria-hidden="true">
      <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round">
        <path d={tileIcon[item.category]} />
      </svg>
    </span>
  );
}

/* ---------- cards ---------- */

function ItemsCard({ ids, t, lang, onAdd }: { ids: string[]; t: ChatCopy; lang: Lang; onAdd: (line: AddLine) => void }) {
  const [done, setDone] = useState<string[]>([]);
  return (
    <div className="cw-items" role="list">
      {ids.map((id) => {
        const item = findItem(id);
        if (!item) return null;
        const isDone = done.includes(id);
        return (
          <div className="cw-item" role="listitem" key={id}>
            <ItemTile id={id} />
            <div className="cw-item-body">
              <b>{item.name}</b>
              <span>
                {rupiah(item.price)}
                {item.temps?.length ? ` · ${item.temps.map((temp) => tempLabel[temp][lang]).join("/")}` : ""}
              </span>
            </div>
            <button
              type="button"
              className={`cw-item-add ${isDone ? "is-done" : ""}`}
              onClick={() => {
                onAdd({ id, qty: 1, ...(item.temps?.length ? { temp: item.temps[0] } : {}), ...(item.grind ? { grind: "whole" as const } : {}) });
                setDone((prev) => [...prev, id]);
              }}
            >
              <Icon name={isDone ? "check" : "plus"} size={14} />
              {isDone ? t.added : t.add}
            </button>
          </div>
        );
      })}
    </div>
  );
}

function AddedCard({ lines, t, lang, onCheckout }: { lines: AddLine[]; t: ChatCopy; lang: Lang; onCheckout: () => void }) {
  const { total, count } = useCart();
  return (
    <div className="cw-receipt">
      <div className="cw-receipt-head">
        <span className="cw-tick">
          <Icon name="check" size={14} />
        </span>
        {t.addedTitle}
      </div>
      <ul>
        {lines.map((line, index) => {
          const item = findItem(line.id);
          if (!item) return null;
          const extra = line.temp ? ` · ${tempLabel[line.temp][lang]}` : "";
          return (
            <li key={index}>
              <span>
                {line.qty}× {item.name}
                <small>{extra}</small>
              </span>
              <b>{rupiah(item.price * line.qty)}</b>
            </li>
          );
        })}
      </ul>
      {count > 0 && (
        <button type="button" className="cw-checkout" onClick={onCheckout}>
          <span>
            {t.checkout} · {count} item
          </span>
          <b>{rupiah(total)}</b>
          <Icon name="arrow" size={16} />
        </button>
      )}
    </div>
  );
}

function HoursCard({ t, lang }: { t: ChatCopy; lang: Lang }) {
  const today = jakartaNow().day;
  const order = [1, 2, 3, 4, 5, 6, 0];
  const sep = lang === "id" ? "." : ":";
  return (
    <div className="cw-hours">
      <b>{t.hoursTitle}</b>
      <ul>
        {order.map((day) => (
          <li key={day} className={day === today ? "is-today" : ""}>
            <span>
              {days[lang][day]}
              {day === today && <em>{t.today}</em>}
            </span>
            <span>
              {clock(site.hours[day]!.open, sep)}–{clock(site.hours[day]!.close, sep)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PlaceCard({ t }: { t: ChatCopy }) {
  return (
    <a className="cw-place" href={mapsLink()} target="_blank" rel="noopener">
      <span className="cw-place-map" aria-hidden="true">
        <svg viewBox="0 0 120 80" preserveAspectRatio="xMidYMid slice">
          <path d="M-5 58 C30 50 50 66 125 46" stroke="#fff" strokeWidth="7" fill="none" opacity=".9" />
          <path d="M40 -5 L52 85" stroke="#fff" strokeWidth="5" fill="none" opacity=".8" />
          <path d="M84 -5 C80 30 92 50 86 85" stroke="#fff" strokeWidth="3" fill="none" opacity=".6" />
          <circle cx="66" cy="36" r="14" fill="rgba(184,105,47,.18)" />
        </svg>
        <span className="cw-place-pin">
          <Icon name="pin" size={18} />
        </span>
      </span>
      <span className="cw-place-text">
        <b>{site.address.street}</b>
        <small>
          {site.address.area}, {site.address.city}
        </small>
        <em>
          {t.directions} <Icon name="arrow-up" size={13} />
        </em>
      </span>
    </a>
  );
}

function StudioCard({ t }: { t: ChatCopy }) {
  return (
    <a className="cw-studio" href={`${site.agency.url}/?ref=sela-chat`} target="_blank" rel="noopener">
      <small>{t.studioKicker}</small>
      <b>{t.studioTitle}</b>
      <span>{t.studioText}</span>
      <em>
        {t.studioCta} <Icon name="arrow-up" size={13} />
      </em>
    </a>
  );
}

function statusLine(status: ReturnType<typeof openStatus>, lang: Lang): string {
  const sep = lang === "id" ? "." : ":";
  if (status.open) return lang === "id" ? `Kafe buka sampai ${clock(status.closesAt)}` : `Café open until ${clock(status.closesAt, sep)}`;
  return lang === "id" ? `Kafe tutup · buka ${clock(status.opensAt)}` : `Café closed · opens ${clock(status.opensAt, sep)}`;
}

/* ---------- the widget ---------- */

export function ChatWidget() {
  const { lang } = useLang();
  const cart = useCart();
  const t = chatCopy[lang];
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [chips, setChips] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState("");
  const [nudge, setNudge] = useState(false);
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState<ReturnType<typeof openStatus> | null>(null);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);

  // Restore this visitor's own conversation. It never leaves the browser except as chat history.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE) || "null") as { messages?: Message[]; chips?: string[] } | null;
      if (Array.isArray(saved?.messages)) {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- restoring after hydration
        setMessages(saved.messages.slice(-MAX_KEPT).map((message) => ({ ...message, fresh: false })));
        if (Array.isArray(saved?.chips)) setChips(saved.chips.slice(0, 4));
      }
    } catch {
      /* a broken store just means a fresh start */
    }
    setReady(true);
    const seen = (() => {
      try {
        return localStorage.getItem(SEEN) === "1";
      } catch {
        return true;
      }
    })();
    const timer = seen ? 0 : window.setTimeout(() => setNudge(true), 3500);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORE, JSON.stringify({ messages: messages.slice(-MAX_KEPT).map(({ fresh: _fresh, ...rest }) => rest), chips }));
    } catch {
      /* storage may be unavailable */
    }
  }, [ready, messages, chips]);

  useEffect(() => {
    const tick = () => setStatus(openStatus());
    tick();
    const timer = window.setInterval(tick, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const scrollDown = useCallback((smooth = true) => {
    const el = log.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" });
  }, []);

  useEffect(() => {
    if (open) scrollDown();
  }, [messages, busy, open, scrollDown]);

  // Open: focus the input, lock the page behind on phones, close on Escape.
  useEffect(() => {
    if (!open) return;
    const phone = window.matchMedia("(max-width: 560px)").matches;
    if (phone) document.documentElement.classList.add("cw-lock");
    const focusTimer = window.setTimeout(() => {
      if (!phone) input.current?.focus();
      scrollDown(false);
    }, 60);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !cart.open) {
        setOpen(false);
        launcher.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.classList.remove("cw-lock");
      document.removeEventListener("keydown", onKey);
      window.clearTimeout(focusTimer);
    };
  }, [open, cart.open, scrollDown]);

  const markSeen = () => {
    setNudge(false);
    try {
      localStorage.setItem(SEEN, "1");
    } catch {
      /* ignore */
    }
  };

  const toggle = () => {
    markSeen();
    setOpen((value) => !value);
  };

  const addLine = useCallback(
    (line: AddLine) => {
      for (let n = 0; n < line.qty; n++) cart.add(line.id, { temp: line.temp, grind: line.grind });
    },
    [cart],
  );

  const checkout = useCallback(() => {
    setOpen(false);
    cart.setOpen(true);
  }, [cart]);

  const apply = useCallback(
    (actions: Action[]) => {
      for (const action of actions) {
        if (action.type === "add") action.lines.forEach(addLine);
        if (action.type === "checkout") window.setTimeout(checkout, 900);
      }
    },
    [addLine, checkout],
  );

  const send = async (text: string) => {
    const content = text.trim().slice(0, 500);
    if (!content || busy) return;
    const userMessage: Message = { id: newId(), role: "user", content };
    const history = [...messages, userMessage];
    setMessages(history);
    setDraft("");
    setChips([]);
    setBusy(true);
    const payload = history.slice(-MAX_SENT).map((message) => ({
      role: message.role,
      content: message.memo ? `${message.content}\n${message.memo}` : message.content,
    }));
    let reply: Omit<ChatReply, "mode"> & { mode?: ChatReply["mode"] };
    const started = Date.now();
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: payload, lang }),
        signal: AbortSignal.timeout(28_000),
      });
      if (!response.ok) throw new Error(String(response.status));
      reply = (await response.json()) as ChatReply;
    } catch {
      // Offline, rate limited or slow: answer here from the same menu data.
      reply = quickReply(payload, lang);
    }
    // A short pause feels like someone reading the message, even when the answer is instant.
    const wait = 650 - (Date.now() - started);
    if (wait > 0) await new Promise((resolve) => window.setTimeout(resolve, wait));
    setMessages((prev) => [...prev, { id: newId(), role: "assistant" as const, content: reply.reply, cards: reply.cards, memo: reply.memo, fresh: true }].slice(-MAX_KEPT));
    setChips(reply.chips?.slice(0, 4) ?? []);
    setBusy(false);
    apply(reply.actions ?? []);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void send(draft);
  };

  const reset = () => {
    setMessages([]);
    setChips([]);
    setDraft("");
    input.current?.focus();
  };

  const settle = useCallback((id: string) => {
    setMessages((prev) => prev.map((message) => (message.id === id ? { ...message, fresh: false } : message)));
  }, []);

  const empty = messages.length === 0;
  const raised = cart.count > 0 && !cart.open;

  return (
    <>
      <div className={`cw-launch-wrap ${raised ? "is-raised" : ""} ${open ? "is-open" : ""}`}>
        {nudge && !open && (
          <div className="cw-nudge" role="status">
            <button type="button" className="cw-nudge-text" onClick={toggle}>
              {t.nudge}
            </button>
            <button type="button" className="cw-nudge-x" aria-label={t.nudgeClose} onClick={markSeen}>
              <Icon name="close" size={12} />
            </button>
          </div>
        )}
        <button ref={launcher} type="button" className="cw-launcher" aria-label={open ? t.close : t.launcher} aria-expanded={open} aria-controls="sela-chat" onClick={toggle}>
          <span className="cw-launcher-ring" aria-hidden="true" />
          <span className="cw-launcher-icon cw-launcher-cup">
            <CupMark size={32} />
          </span>
          <span className="cw-launcher-icon cw-launcher-x">
            <Icon name="close" size={24} />
          </span>
          {!open && nudge && <span className="cw-launcher-dot" aria-hidden="true" />}
        </button>
      </div>

      <div id="sela-chat" ref={panel} className={`cw-panel ${open ? "is-open" : ""}`} role="dialog" aria-modal="false" aria-label={t.launcher} inert={!open}>
        <header className="cw-head">
          <span className="cw-avatar" aria-hidden="true">
            <CupMark size={24} />
            <i className={status && !status.open ? "is-closed" : ""} />
          </span>
          <span className="cw-head-text">
            <b>{t.title}</b>
            <small>
              {status ? statusLine(status, lang) : t.online}
            </small>
          </span>
          {!empty && (
            <button type="button" className="cw-head-btn" onClick={reset} aria-label={t.reset} title={t.reset}>
              <Glyph name="reset" size={18} />
            </button>
          )}
          <button type="button" className="cw-head-btn cw-head-cart" onClick={checkout} aria-label={t.cart} title={t.cart}>
            <Icon name="bag" size={18} />
            {cart.count > 0 && <span className="cw-head-count">{cart.count}</span>}
          </button>
          <button
            type="button"
            className="cw-head-btn"
            onClick={() => {
              setOpen(false);
              launcher.current?.focus();
            }}
            aria-label={t.close}
            title={t.close}
          >
            <Icon name="close" size={18} />
          </button>
        </header>

        <div className="cw-log" ref={log} aria-live="polite">
          {empty && (
            <div className="cw-welcome">
              <span className="cw-welcome-cup" aria-hidden="true">
                <CupMark size={44} />
              </span>
              <h2>
                {t.hello} <em>{t.helloAccent}</em>
              </h2>
              <p>{t.intro}</p>
              <div className="cw-starters">
                {t.starters.map((starter) => (
                  <button key={starter.label} type="button" onClick={() => void send(starter.text)}>
                    <span className="cw-starter-icon">
                      <Glyph name={starter.icon} size={17} />
                    </span>
                    {starter.label}
                  </button>
                ))}
              </div>
              <button type="button" className="cw-try" onClick={() => void send(t.tryText)}>
                <small>{t.tryLabel}</small>
                <span>“{t.tryText}”</span>
              </button>
            </div>
          )}

          {messages.map((message) =>
            message.role === "user" ? (
              <div key={message.id} className="cw-msg cw-user">
                <p>{message.content}</p>
              </div>
            ) : (
              <div key={message.id} className="cw-msg cw-bot">
                <span className="cw-bot-avatar" aria-hidden="true">
                  <CupMark size={16} />
                </span>
                <div className="cw-bot-body">
                  <div className="cw-bubble">{message.fresh ? <Typewriter text={message.content} onDone={() => settle(message.id)} /> : <Markdown text={message.content} />}</div>
                  {!message.fresh &&
                    message.cards?.map((card, index) => (
                      <div className="cw-card-wrap" key={index}>
                        {card.type === "items" && <ItemsCard ids={card.ids} t={t} lang={lang} onAdd={addLine} />}
                        {card.type === "added" && <AddedCard lines={card.lines} t={t} lang={lang} onCheckout={checkout} />}
                        {card.type === "hours" && <HoursCard t={t} lang={lang} />}
                        {card.type === "place" && <PlaceCard t={t} />}
                        {card.type === "studio" && <StudioCard t={t} />}
                      </div>
                    ))}
                </div>
              </div>
            ),
          )}

          {busy && (
            <div className="cw-msg cw-bot" aria-label={t.typing}>
              <span className="cw-bot-avatar" aria-hidden="true">
                <CupMark size={16} />
              </span>
              <div className="cw-typing" aria-hidden="true">
                <i />
                <i />
                <i />
              </div>
            </div>
          )}
        </div>

        <div className="cw-foot">
          {chips.length > 0 && !busy && (
            <div className="cw-chips">
              {chips.map((chip) => (
                <button key={chip} type="button" onClick={() => void send(chip)}>
                  {chip}
                </button>
              ))}
            </div>
          )}
          <form className="cw-form" onSubmit={submit}>
            <textarea
              ref={input}
              rows={1}
              value={draft}
              maxLength={500}
              placeholder={t.placeholder}
              aria-label={t.placeholder}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  void send(draft);
                }
              }}
            />
            <button type="submit" className="cw-send" disabled={!draft.trim() || busy} aria-label={t.send}>
              <Glyph name="send" size={18} />
            </button>
          </form>
          <p className="cw-credit">
            {t.footer}{" "}
            <a href={`${site.agency.url}/?ref=sela-chat`} target="_blank" rel="noopener">
              {site.agency.name}
            </a>
          </p>
        </div>
      </div>
    </>
  );
}
