"use client";

import { useEffect, useState } from "react";
import { days } from "@/content/site";
import { clock } from "@/lib/format";
import { openStatus, type OpenStatus } from "@/lib/hours";
import { useLang } from "./LangProvider";

/** Live "open now · closes 22.00" pill, always in Jakarta time. */
export function OpenBadge({ className = "" }: { className?: string }) {
  const { t, lang } = useLang();
  const [status, setStatus] = useState<OpenStatus | null>(null);

  useEffect(() => {
    const tick = () => setStatus(openStatus());
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, []);

  if (!status) return <span className={`open-badge ${className}`} aria-hidden="true" />;

  const text = status.open
    ? `${status.closingSoon ? t.closingSoon : t.openNow} · ${t.closesAt} ${clock(status.closesAt)}`
    : `${t.closed} · ${t.opensAt} ${status.today ? t.opensToday : days[lang][status.opensDay]} ${clock(status.opensAt)}`;

  return (
    <span className={`open-badge ${status.open ? "is-open" : "is-closed"} ${className}`}>
      <i aria-hidden="true" />
      {text}
    </span>
  );
}
