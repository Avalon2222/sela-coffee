import { findItem, menu } from "../../content/menu.ts";
import { cleanLines, detectLang, findItems } from "./parse.ts";
import { systemPrompt } from "./prompt.ts";
import { addedAnswer, intentOf, replyLanguage } from "./quick.ts";
import type { Action, AddLine, Card, ChatReply, ChatTurn, Lang } from "./types.ts";

/**
 * The AI mode: a language model that can put items in the cart. The model decides what
 * to say; prices, cards and cart lines always come from the menu data.
 * Speaks the OpenAI-compatible chat API (Groq by default).
 */
const API_URL = process.env.CHAT_API_URL || "https://api.groq.com/openai/v1/chat/completions";

type ModelChoice = { id: string; extra?: Record<string, unknown> };

/** Tried in order. Quotas are counted per model, so the later ones add capacity. */
const DEFAULT_MODELS: ModelChoice[] = [
  { id: "openai/gpt-oss-120b", extra: { reasoning_effort: "low" } },
  { id: "openai/gpt-oss-20b", extra: { reasoning_effort: "low" } },
  { id: "qwen/qwen3.8-27b", extra: { reasoning_effort: "none" } },
];

const MAX_TOKENS = 450;
const DEADLINE_MS = 20_000;
const PER_CALL_MS = 10_000;

export const toolDefinitions = [
  {
    type: "function",
    function: {
      name: "add_to_cart",
      description: "Put items in the guest's cart when they ask to order or add something.",
      parameters: {
        type: "object",
        properties: {
          items: {
            type: "array",
            items: {
              type: "object",
              properties: {
                item: { type: "string", description: "Exact menu name" },
                qty: { type: "integer" },
                temp: { type: "string", enum: ["hot", "iced"], description: "Only if the guest said" },
                grind: { type: "string", enum: ["whole", "filter", "espresso", "tubruk"], description: "Beans only" },
              },
              required: ["item", "qty"],
            },
          },
        },
        required: ["items"],
      },
    },
  },
] as const;

/* ---------- reply helpers ---------- */

/** Removes reasoning blocks and any internal record the model echoed by mistake. */
export function cleanReply(text: unknown): string {
  return String(text || "")
    .replace(/<think>[\s\S]*?<\/think>/g, "")
    .replace(/<think>[\s\S]*$/, "")
    .replace(/\[catatan sistem[^\]]*\]?/gi, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** House style: Indonesian replies write times as 22.00, never 22:00. English replies don't say "Kak". */
export function houseStyle(reply: string, lang: Lang): string {
  // "Kak" is Indonesian; in English it reads odd.
  if ((detectLang(reply) ?? lang) !== "id") return reply.replace(/,?\s+Kak\b(?=[!.,?])/g, "").replace(/\bKak,?\s+/g, "").replace(/^[a-z]/, (letter) => letter.toUpperCase());
  return reply.replace(/\b([01]?\d|2[0-3]):([0-5]\d)\b/g, "$1.$2");
}

/** Items the reply offers: names in bold first, else any menu name it mentions. At most four. */
export function offeredItems(reply: string): string[] {
  const bold = [...reply.matchAll(/\*\*([^*]+)\*\*/g)].map((match) => match[1]).join(" | ");
  const lower = bold.toLowerCase();
  const fromBold = bold
    ? menu
        .filter((item) => lower.includes(item.name.toLowerCase()))
        .sort((a, b) => lower.indexOf(a.name.toLowerCase()) - lower.indexOf(b.name.toLowerCase()))
        .map((item) => item.id)
    : [];
  const ids = fromBold.length ? fromBold : findItems(bold || reply);
  return ids.length <= 4 ? ids : [];
}

/** Chips after an AI answer: order the first offered items, or the usual starters. */
export function chipsFor(ids: string[], lang: Lang, added: boolean): string[] {
  if (added) return lang === "id" ? ["Checkout sekarang", "Tambah Croissant Pandan", "Rekomendasi lain"] : ["Check out now", "Add a Croissant Pandan", "More ideas"];
  if (ids.length) {
    return ids
      .slice(0, 2)
      .map((id) => (lang === "id" ? `Pesan 1 ${findItem(id)!.name}` : `Order 1 ${findItem(id)!.name}`))
      .concat(lang === "id" ? ["Yang lain dong"] : ["Something else"]);
  }
  return lang === "id" ? ["Rekomendasi kopi", "Lagi buka nggak?", "Lokasinya di mana?"] : ["Recommend a coffee", "Are you open now?", "Where are you?"];
}

/* ---------- talking to the model ---------- */

type ToolCall = { id: string; type: "function"; function: { name: string; arguments: string } };
type ApiMessage =
  | { role: "system" | "user"; content: string }
  | { role: "assistant"; content: string | null; tool_calls?: ToolCall[] }
  | { role: "tool"; tool_call_id: string; content: string };
type ModelMessage = { content: string | null; tool_calls?: ToolCall[] };

class HttpError extends Error {
  status: number;
  code: string;
  retryAfter: number;
  constructor(status: number, code = "", retryAfter = 0) {
    super(`HTTP ${status}`);
    this.status = status;
    this.code = code;
    this.retryAfter = retryAfter;
  }
}

class Unavailable extends Error {}

function modelList(): ModelChoice[] {
  const preferred = (process.env.CHAT_MODEL || "").trim();
  if (!preferred) return DEFAULT_MODELS;
  return [DEFAULT_MODELS.find((model) => model.id === preferred) || { id: preferred }, ...DEFAULT_MODELS.filter((model) => model.id !== preferred)];
}

async function call(key: string, body: Record<string, unknown>, remainingMs: number): Promise<ModelMessage> {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(Math.max(1000, Math.min(PER_CALL_MS, remainingMs))),
  });
  if (!response.ok) {
    const problem = (await response.json().catch(() => null)) as { error?: { code?: unknown; type?: unknown } } | null;
    const code = String(problem?.error?.code || problem?.error?.type || "").replace(/[^a-z0-9_]/gi, "").slice(0, 40);
    throw new HttpError(response.status, code, Number(response.headers.get("retry-after")) || 0);
  }
  const data = (await response.json()) as { choices?: { message?: ModelMessage }[] };
  const message = data.choices?.[0]?.message;
  return { content: message?.content ?? null, tool_calls: message?.tool_calls };
}

function parseArgs(raw: string): Record<string, unknown> {
  try {
    const parsed: unknown = JSON.parse(raw || "{}");
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/** A model that just answered "rate limited" is left alone until its limit resets. */
const restingUntil = new Map<string, number>();

export type AgentResult = { answer?: Omit<ChatReply, "mode">; model?: string; attempts: { model: string; result: string }[] };

export async function askAgent(key: string, history: ChatTurn[], uiLang: Lang, now: Date = new Date()): Promise<AgentResult> {
  const deadline = Date.now() + DEADLINE_MS;
  const attempts: AgentResult["attempts"] = [];
  const models = modelList();
  const lang = replyLanguage(history, uiLang);
  const messages: ApiMessage[] = [{ role: "system", content: systemPrompt(now, lang) }, ...history.map((turn) => ({ role: turn.role, content: turn.content }) as ApiMessage)];
  const added: AddLine[] = [];
  let current = 0;

  async function next(toolChoice: "auto" | "none"): Promise<ModelMessage> {
    for (; current < models.length; current++) {
      const model = models[current]!;
      const remaining = deadline - Date.now();
      if (remaining < 1500) throw new Unavailable("deadline");
      if ((restingUntil.get(model.id) ?? 0) > Date.now()) {
        attempts.push({ model: model.id, result: "resting" });
        continue;
      }
      try {
        const message = await call(
          key,
          { model: model.id, temperature: 0.4, max_completion_tokens: MAX_TOKENS, messages, tools: toolDefinitions, tool_choice: toolChoice, ...(model.extra || {}) },
          remaining,
        );
        if ((message.tool_calls?.length ?? 0) > 0 || cleanReply(message.content)) return message;
        attempts.push({ model: model.id, result: "empty" });
      } catch (error) {
        const http = error instanceof HttpError ? error : null;
        attempts.push({ model: model.id, result: http ? `${http.status}${http.code ? ` ${http.code}` : ""}` : (error as Error).name || "error" });
        if (http?.status === 429) restingUntil.set(model.id, Date.now() + Math.min(60_000, Math.max(5, http.retryAfter) * 1000));
        if (http && (http.status === 401 || http.status === 403)) throw new Unavailable("key");
      }
    }
    throw new Unavailable("models");
  }

  try {
    for (let round = 0; round <= 2; round++) {
      const message = await next(round === 2 ? "none" : "auto");
      const calls = round === 2 ? [] : (message.tool_calls ?? []).slice(0, 2);
      if (!calls.length) {
        const reply = houseStyle(cleanReply(message.content), lang);
        if (!reply) break;
        attempts.push({ model: models[current]!.id, result: "ok" });
        return { answer: finish(reply, added, history, lang), model: models[current]!.id, attempts };
      }
      messages.push({ role: "assistant", content: message.content ?? "", tool_calls: calls });
      for (const toolCall of calls) {
        let result: unknown = { ok: false, problem: "unknown_tool" };
        if (toolCall.function.name === "add_to_cart") {
          const lines = cleanLines(parseArgs(toolCall.function.arguments).items);
          added.push(...lines);
          result = lines.length
            ? { ok: true, added: lines.map((line) => ({ item: findItem(line.id)!.name, qty: line.qty, temp: line.temp, grind: line.grind })) }
            : { ok: false, problem: "Item not on the menu. Offer the closest items from the menu." };
        }
        messages.push({ role: "tool", tool_call_id: toolCall.id, content: JSON.stringify(result) });
      }
    }
  } catch (error) {
    if (!(error instanceof Unavailable)) throw error;
  }
  return { attempts };
}

/** Cards, actions and chips around the model's words. Everything here comes from checked data. */
export function finish(reply: string, added: AddLine[], history: ChatTurn[], lang: Lang): Omit<ChatReply, "mode"> {
  const cards: Card[] = [];
  const actions: Action[] = [];
  let memo: string | undefined;
  if (added.length) {
    const base = addedAnswer(added, lang);
    cards.push(...base.cards);
    actions.push(...base.actions);
    memo = base.memo;
  }
  const offered = added.length ? [] : offeredItems(reply);
  if (offered.length) cards.push({ type: "items", ids: offered });
  const intent = intentOf(history[history.length - 1]?.content ?? "");
  if (!added.length) {
    if (intent === "hours") cards.push({ type: "hours" });
    if (intent === "place") cards.push({ type: "place" });
    if (intent === "about" || /adfa stones/i.test(reply)) cards.push({ type: "studio" });
    if (intent === "checkout") actions.push({ type: "checkout" });
  }
  return { reply, cards, actions, chips: chipsFor(offered, lang, added.length > 0), ...(memo ? { memo } : {}) };
}
