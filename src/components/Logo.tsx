/** Sela's mark: a coffee bean whose crease is the "pause" in the name. */
export function BeanMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <ellipse cx="16" cy="16" rx="10.5" ry="13.5" transform="rotate(28 16 16)" fill="currentColor" />
      <path d="M12.2 4.8c4.6 4.4 1.8 9.2 3.8 11.6 2.3 2.8 6.9 3.6 4.2 11" fill="none" stroke="var(--paper)" strokeWidth="2.1" strokeLinecap="round" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="logo">
      <BeanMark />
      <span className="logo-word">
        sela<span className="logo-dot">.</span>
      </span>
    </span>
  );
}
