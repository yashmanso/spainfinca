/**
 * Pure helpers for the progress page and its API route.
 * They live here (not in route.ts) so they can be tested without a server.
 */

export type StepKind = "actual" | "estimate" | "mixed";
export type PhaseStatus = "done" | "active" | "pending" | string;

export interface ProgressStep {
  phase: string;
  action: string;
  /** Null or missing when no figure exists. */
  tokens: number | null;
  kind: StepKind;
  decision: string | null;
  note?: string;
}

export interface ProgressPhase {
  id: string;
  name: string;
  status: PhaseStatus;
}

export interface ProgressData {
  project: string;
  updated: string;
  tokenNote: string;
  budget: { researchEstimate: [number, number] | null; buildEstimate: [number, number] | null };
  phases: ProgressPhase[];
  steps: ProgressStep[];
  gate: { name: string; status: string; decisions?: string; pending: string[] } | null;
}

export interface Decision {
  id: string;
  title: string;
  /** Text after "- Chosen:", with markdown emphasis removed. */
  chosen?: string;
  /** Date in the heading, for example "(2026-12-15)". */
  date?: string;
  /** Every "- Key: value" line under the heading (Options, Rationale, Lesson, ...), in order. */
  fields: Array<{ key: string; value: string }>;
}

export interface ProgressResponse {
  progress: ProgressData;
  decisions: Decision[];
}

const asString = (x: unknown, fallback = ""): string => (typeof x === "string" ? x : fallback);
const asObject = (x: unknown): Record<string, unknown> =>
  typeof x === "object" && x !== null && !Array.isArray(x) ? (x as Record<string, unknown>) : {};

function asRange(x: unknown): [number, number] | null {
  if (!Array.isArray(x) || x.length !== 2) return null;
  const [a, b] = x;
  if (typeof a !== "number" || typeof b !== "number" || !Number.isFinite(a) || !Number.isFinite(b)) return null;
  return a <= b ? [a, b] : [b, a];
}

/** Turns whatever is in data/progress.json into a safe shape. Missing fields get neutral defaults. */
export function normalizeProgress(raw: unknown): ProgressData {
  const r = asObject(raw);
  const budget = asObject(r.budget);
  const phases: ProgressPhase[] = Array.isArray(r.phases)
    ? r.phases.map((p, i) => {
        const o = asObject(p);
        return { id: asString(o.id, `P${i}`), name: asString(o.name, "(unnamed)"), status: asString(o.status, "pending") };
      })
    : [];
  const steps: ProgressStep[] = Array.isArray(r.steps)
    ? r.steps.map((s) => {
        const o = asObject(s);
        const tokens = typeof o.tokens === "number" && Number.isFinite(o.tokens) ? o.tokens : null;
        const kind: StepKind = o.kind === "actual" || o.kind === "mixed" ? o.kind : "estimate";
        return {
          phase: asString(o.phase, "?"),
          action: asString(o.action, "(no description)"),
          tokens,
          kind,
          decision: typeof o.decision === "string" ? o.decision : null,
          note: typeof o.note === "string" ? o.note : undefined,
        };
      })
    : [];
  const g = r.gate === undefined || r.gate === null ? null : asObject(r.gate);
  return {
    project: asString(r.project, "Project"),
    updated: asString(r.updated),
    tokenNote: asString(r.tokenNote),
    budget: { researchEstimate: asRange(budget.researchEstimate), buildEstimate: asRange(budget.buildEstimate) },
    phases,
    steps,
    gate: g
      ? {
          name: asString(g.name, "Gate"),
          status: asString(g.status, "unknown"),
          decisions: typeof g.decisions === "string" ? g.decisions : undefined,
          pending: Array.isArray(g.pending) ? g.pending.filter((x): x is string => typeof x === "string") : [],
        }
      : null,
  };
}

const stripMarkdown = (s: string) => s.replace(/\*\*|__|`/g, "").trim();

/**
 * Reads decision headings such as "## D010 - Research import (2026-11-11)" from the decision log.
 * The "- Chosen:" line below a heading, if present, is attached to it.
 */
export function parseDecisions(markdown: string): Decision[] {
  const out: Decision[] = [];
  let current: Decision | null = null;
  for (const line of markdown.split(/\r?\n/)) {
    if (line.startsWith("## ")) {
      const m = line.match(/^## (D\d+)\b\s*(?:[-–—:]\s*)?(.*)$/);
      if (m) {
        const dm = m[2].match(/\((\d{4}-\d{2}-\d{2})[^)]*\)\s*$/);
        current = { id: m[1], title: m[2].replace(/\s*\([^)]*\)\s*$/, "").trim(), date: dm?.[1], fields: [] };
        out.push(current);
      } else current = null;
      continue;
    }
    if (!current) continue;
    const f = line.match(/^\s*-\s*([A-Z][A-Za-z -]{1,30}):\s*(.*)$/);
    if (f) {
      const value = stripMarkdown(f[2]);
      current.fields.push({ key: f[1].trim(), value });
      if (f[1].trim() === "Chosen" && current.chosen === undefined) current.chosen = value;
    } else if (line.trim() && current.fields.length) {
      // A continuation line belongs to the field above it.
      const last = current.fields[current.fields.length - 1];
      last.value += " " + stripMarkdown(line.replace(/^\s*[-*]\s*/, ""));
    }
  }
  return out;
}

export interface TokenTotals {
  total: number;
  actual: number;
  /** Estimates and mixed steps. A mixed step has no exact split, so all of it counts here. */
  estimate: number;
  missing: number;
}

export function sumTokens(steps: ProgressStep[]): TokenTotals {
  const t: TokenTotals = { total: 0, actual: 0, estimate: 0, missing: 0 };
  for (const s of steps) {
    if (s.tokens === null) {
      t.missing += 1;
      continue;
    }
    t.total += s.tokens;
    if (s.kind === "actual") t.actual += s.tokens;
    else t.estimate += s.tokens;
  }
  return t;
}

export interface PhaseTokens {
  phase: string;
  actual: number;
  estimate: number;
  total: number;
}

/** Token totals per phase, in the order the phases are listed, followed by any phase id only seen in steps. */
export function tokensByPhase(phases: ProgressPhase[], steps: ProgressStep[]): PhaseTokens[] {
  const ids = phases.map((p) => p.id);
  for (const s of steps) if (!ids.includes(s.phase)) ids.push(s.phase);
  return ids.map((id) => {
    const t = sumTokens(steps.filter((s) => s.phase === id));
    return { phase: id, actual: t.actual, estimate: t.estimate, total: t.total };
  });
}

/** Steps where a question was put to the user. */
export function questionSteps(steps: ProgressStep[]): ProgressStep[] {
  return steps.filter((s) => /^\s*asked\b/i.test(s.action));
}

/** Top of the combined research and build range, or null when neither range exists. */
export function budgetCeiling(b: ProgressData["budget"]): number | null {
  const parts = [b.researchEstimate?.[1], b.buildEstimate?.[1]].filter((x): x is number => typeof x === "number");
  return parts.length ? parts.reduce((a, c) => a + c, 0) : null;
}
export function budgetFloor(b: ProgressData["budget"]): number | null {
  const parts = [b.researchEstimate?.[0], b.buildEstimate?.[0]].filter((x): x is number => typeof x === "number");
  return parts.length ? parts.reduce((a, c) => a + c, 0) : null;
}
