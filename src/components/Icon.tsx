const paths: Record<string, string> = {
  bag: "M6 7h12l-1 13H7L6 7Zm3 0V6a3 3 0 0 1 6 0v1",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  close: "M6 6l12 12M18 6 6 18",
  arrow: "M5 12h14M13 6l6 6-6 6",
  "arrow-up": "M7 17 17 7M8 7h9v9",
  pin: "M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Zm0-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-13v4.5l3 2",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm9 2-4.2-4.2",
  check: "M5 12.5 10 17 19 7",
  chevron: "M6 9l6 6 6-6",
  trash: "M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13",
  flame: "M12 21c-3.9 0-6.5-2.6-6.5-6.1 0-3.4 2.6-5.6 4-8.4.5 2 1.6 3.2 3 4 .2-1.7.9-3.6 2.6-5.5.7 3 3.4 5.1 3.4 9.4 0 3.6-2.6 6.6-6.5 6.6Z",
  wa: "M4 20l1.2-3.6A8 8 0 1 1 8 19l-4 1Zm5.2-11.6c-.3 0-.7.1-.9.5-.3.4-.8 1-.8 2.2s.9 2.5 1 2.7c.2.2 1.8 2.8 4.4 3.8 2.1.8 2.6.7 3.1.6.5 0 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.6-.3l-1.9-.9c-.3-.1-.5-.1-.7.1l-.8 1c-.1.2-.3.2-.6.1-.3-.1-1.1-.4-2.1-1.3-.8-.7-1.3-1.5-1.5-1.8-.1-.3 0-.4.1-.5l.4-.5.3-.5v-.5l-.9-2c-.2-.4-.4-.4-.6-.4h-.5Z",
};

export function Icon({ name, size = 18, className }: { name: keyof typeof paths | string; size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}
