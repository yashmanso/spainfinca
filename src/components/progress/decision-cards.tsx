"use client";
import { useLang } from "@/lib/i18n";
import { Badge } from "@/components/ui/badge";
import type { Decision } from "@/app/api/progress/parse";

export function DecisionCards({ decisions }: { decisions: Decision[] }) {
  const { t } = useLang();
  if (decisions.length === 0) return <p className="text-sm text-muted-foreground">{t({ en: "No decisions found in docs/DECISIONS.md.", sv: "Inga beslut hittades i docs/DECISIONS.md." })}</p>;
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {decisions.map((d) => (
        <article key={d.id} className="rounded-lg border bg-card p-3 text-card-foreground">
          <div className="flex items-center gap-2">
            <Badge variant="secondary">{d.id}</Badge>
          </div>
          <h3 className="mt-2 text-sm font-medium leading-snug">{d.title || "(untitled)"}</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {d.chosen ? <><span className="font-medium text-foreground">{t({ en: "Chosen: ", sv: "Valt: " })}</span>{d.chosen}</> : t({ en: "No choice recorded yet.", sv: "Inget val är registrerat ännu." })}
          </p>
        </article>
      ))}
    </div>
  );
}
