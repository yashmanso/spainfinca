"use client";
import { useEffect, useState } from "react";
import { Lightbulb } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Decision, ProgressResponse } from "@/app/api/progress/parse";

const ORDER = ["Asked", "Options", "Chosen", "Why", "Trade-off", "Lesson"];

/** Reads docs/DECISIONS.md (through /api/progress) and shows every decision with its reasoning. */
export default function DecisionsPage() {
  const [decisions, setDecisions] = useState<Decision[] | null>(null);
  const [q, setQ] = useState("");
  useEffect(() => {
    void (async () => {
      const j = (await (await fetch("/api/progress", { cache: "no-store" })).json()) as ProgressResponse;
      setDecisions(j.decisions);
    })();
  }, []);

  const shown = (decisions ?? []).filter((d) => !q || JSON.stringify(d).toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Decisions</h1>
        <p className="max-w-3xl text-sm text-muted-foreground">
          Every consequential choice in this project: the options, what was chosen, why, and what you can learn from it for other
          projects. Source: docs/DECISIONS.md in the repository.
        </p>
      </div>
      <input
        className="h-8 w-full max-w-sm rounded-md border bg-background px-2 text-sm"
        placeholder="Search decisions..."
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {!decisions && <p className="text-sm text-muted-foreground">Loading...</p>}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {shown.map((d) => {
          const rank = (k: string) => (ORDER.includes(k) ? ORDER.indexOf(k) : 99);
          const fields = [...d.fields].sort((a, b) => rank(a.key) - rank(b.key));
          return (
            <Card key={d.id}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Badge variant="secondary">{d.id}</Badge> {d.title}
                </CardTitle>
                {d.date && <CardDescription>{d.date}</CardDescription>}
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {fields.map((f, i) =>
                  f.key === "Lesson" ? (
                    <div key={i} className="flex gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 p-2">
                      <Lightbulb className="mt-0.5 size-4 shrink-0 text-amber-500" />
                      <p>{f.value}</p>
                    </div>
                  ) : (
                    <p key={i}>
                      <span className="font-medium">{f.key}: </span>
                      <span className={f.key === "Chosen" ? "font-medium text-foreground" : "text-muted-foreground"}>{f.value}</span>
                    </p>
                  ),
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
