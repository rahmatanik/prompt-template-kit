export interface Variable { name: string; required: boolean; default?: string }
export type Values = Record<string, unknown>;

export class MissingVariablesError extends Error {
  readonly missing: string[];
  constructor(missing: string[]) {
    super(`Missing template variable${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}`);
    this.name = "MissingVariablesError";
    this.missing = missing;
  }
}

const VAR = /(\\)?\{\{\s*([A-Za-z_][\w.-]*)\s*(?:\|([^}]*))?\}\}/g;

function str(v: unknown): string {
  if (typeof v === "string") return v;
  if (v === null || v === undefined) return "";
  if (typeof v === "object") return JSON.stringify(v, null, 2);
  return String(v);
}

export interface Template {
  source: string;
  variables: Variable[];
  /** Names that are required but absent (or empty string) in `values`. */
  missing(values: Values): string[];
  render(values?: Values, options?: { allowMissing?: boolean }): string;
}

/** `{{name}}` is required, `{{name|fallback text}}` is optional, `\{{name}}` is a literal. */
export function compile(source: string): Template {
  const variables = new Map<string, Variable>();
  for (const m of source.matchAll(VAR)) {
    if (m[1]) continue;
    const [, , name, dflt] = m as unknown as [string, string | undefined, string, string | undefined];
    const prev = variables.get(name);
    const required = dflt === undefined;
    variables.set(name, { name, required: prev ? prev.required && required : required, default: prev?.default ?? dflt?.trim() });
  }
  const list = [...variables.values()];
  const present = (values: Values, name: string) => values[name] !== undefined && values[name] !== null && str(values[name]) !== "";
  return {
    source,
    variables: list,
    missing: (values) => list.filter((v) => v.required && !present(values, v.name)).map((v) => v.name),
    render(values = {}, options = {}) {
      const missing = this.missing(values);
      if (missing.length && !options.allowMissing) throw new MissingVariablesError(missing);
      return source.replace(VAR, (_all, escaped: string | undefined, name: string, dflt: string | undefined) => {
        if (escaped) return `{{${name}${dflt !== undefined ? "|" + dflt : ""}}}`;
        if (present(values, name)) return str(values[name]);
        return dflt !== undefined ? dflt.trim() : "";
      });
    },
  };
}

/** Rough token estimate (≈4 characters per token for English). Use your provider's tokenizer for billing-grade numbers. */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

/** Keep whole paragraphs from the start until the budget is used; cut the last one at a sentence or word boundary. */
export function trimToBudget(text: string, maxTokens: number, ellipsis = "…"): string {
  if (estimateTokens(text) <= maxTokens) return text;
  const budget = maxTokens * 4;
  let out = "";
  for (const para of text.split(/\n{2,}/)) {
    const next = out ? out + "\n\n" + para : para;
    if (next.length <= budget) { out = next; continue; }
    const room = budget - (out ? out.length + 2 : 0) - ellipsis.length;
    if (room > 20) {
      const slice = para.slice(0, room);
      const cut = Math.max(slice.lastIndexOf(". "), slice.lastIndexOf("\n"), slice.lastIndexOf(" "));
      out += (out ? "\n\n" : "") + slice.slice(0, cut > room * 0.5 ? cut : room).trimEnd() + ellipsis;
    } else if (out) out += ellipsis;
    break;
  }
  return out || text.slice(0, Math.max(0, budget - ellipsis.length)) + ellipsis;
}

export interface Example { input: string; output: string }

/** Format few-shot examples as labelled pairs. */
export function fewShot(examples: Example[], opts: { inputLabel?: string; outputLabel?: string } = {}): string {
  const i = opts.inputLabel ?? "Input", o = opts.outputLabel ?? "Output";
  return examples.map((e) => `${i}: ${e.input}\n${o}: ${e.output}`).join("\n\n");
}
