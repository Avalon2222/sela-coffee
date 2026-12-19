/** "Rp24.000" — rupiah with Indonesian thousands separators, no decimals. */
export function rupiah(value: number): string {
  const digits = Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `Rp${digits}`;
}

/** Minutes since midnight → "07.00" (Indonesian style) or "07:00". */
export function clock(minutes: number, sep: "." | ":" = "."): string {
  const m = ((minutes % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  return `${String(h).padStart(2, "0")}${sep}${String(m % 60).padStart(2, "0")}`;
}
