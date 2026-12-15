"use client";
import { Check, Circle, Loader2 } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { ProgressPhase } from "@/app/api/progress/parse";

const STATUS_TEXT: Record<string, { en: string; sv: string }> = {
  done: { en: "Done", sv: "Klar" },
  active: { en: "In progress", sv: "Pågår" },
  pending: { en: "Not started", sv: "Ej påbörjad" },
};

export function PhaseStepper({ phases }: { phases: ProgressPhase[] }) {
  const { t } = useLang();
  if (phases.length === 0) {
    return <p className="text-sm text-muted-foreground">{t({ en: "No phases are listed yet.", sv: "Inga faser är listade ännu." })}</p>;
  }
  // The first pending phase after finished work counts as the current one when nothing is marked active.
  const hasActive = phases.some((p) => p.status === "active");
  const firstPending = phases.findIndex((p) => p.status === "pending");
  return (
    <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {phases.map((p, i) => {
        const status = !hasActive && i === firstPending && phases.some((x) => x.status === "done") ? "next" : p.status;
        const text = status === "next" ? { en: "Next", sv: "Nästa" } : STATUS_TEXT[p.status] ?? { en: p.status, sv: p.status };
        return (
          <li
            key={p.id}
            className={cn(
              "flex items-start gap-3 rounded-lg border p-3",
              p.status === "done" && "border-emerald-600/40 bg-emerald-600/5",
              p.status === "active" && "border-blue-600/50 bg-blue-600/5",
            )}
          >
            <span
              className={cn(
                "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border text-muted-foreground",
                p.status === "done" && "border-emerald-600 bg-emerald-600 text-white",
                p.status === "active" && "border-blue-600 text-blue-600",
              )}
              aria-hidden
            >
              {p.status === "done" ? <Check className="size-3.5" /> : p.status === "active" ? <Loader2 className="size-3.5 animate-spin" /> : <Circle className="size-3" />}
            </span>
            <div className="min-w-0">
              <div className="text-xs font-medium text-muted-foreground">{p.id}</div>
              <div className="text-sm font-medium leading-snug">{p.name}</div>
              <div className="mt-1 text-xs text-muted-foreground">{t(text)}</div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
