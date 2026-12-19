import type { Grind, Temp } from "../../content/menu.ts";
import type { Lang } from "../../content/site.ts";

export type { Lang };

/** One line the assistant puts in the guest's cart. Checked against the menu on the server. */
export type AddLine = { id: string; qty: number; temp?: Temp; grind?: Grind };

/** Something the chat shows besides text. Built on the server from checked data only. */
export type Card =
  | { type: "items"; ids: string[] }
  | { type: "added"; lines: AddLine[] }
  | { type: "hours" }
  | { type: "place" }
  | { type: "studio" };

/** Something the page does for the guest. */
export type Action = { type: "add"; lines: AddLine[] } | { type: "checkout" };

export type ChatTurn = { role: "user" | "assistant"; content: string };

export type ChatReply = {
  reply: string;
  cards: Card[];
  actions: Action[];
  /** Follow-up suggestions shown as tappable chips. */
  chips: string[];
  /** A short internal record of what happened, sent back with the history on the next turn. */
  memo?: string;
  mode: "ai" | "quick";
};
