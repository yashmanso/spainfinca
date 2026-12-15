"use client";
import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PhaseStepper } from "@/components/progress/phase-stepper";
import { TokenPanel } from "@/components/progress/token-panel";
import { QuestionsTable, StepsTable } from "@/components/progress/steps-table";
import { DecisionCards } from "@/components/progress/decision-cards";
import { questionSteps } from "@/app/api/progress/parse";
import type { ProgressResponse } from "@/app/api/progress/parse";

const REFRESH_MS = 15_000;

export default function ProgressPage() {
  const { t } = useLang();
  const [data, setData] = useState<ProgressResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fetchedAt, setFetchedAt] = useState<Date | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/progress", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || json.error) throw new Error(json.error ?? `HTTP ${res.status}`);
      setData(json as ProgressResponse);
      setError(null);
      setFetchedAt(new Date());
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    const first = setTimeout(() => void load(), 0);
    const id = setInterval(() => void load(), REFRESH_MS);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [load]);

  const p = data?.progress;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t({ en: "Progress", sv: "Framsteg" })}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {p?.project ? `${p.project}. ` : ""}
            {p?.updated ? t({ en: `Log updated ${p.updated}. `, sv: `Loggen uppdaterad ${p.updated}. ` }) : ""}
            {t({ en: "This page refreshes every 15 seconds.", sv: "Sidan uppdateras var 15:e sekund." })}
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {fetchedAt && <span>{t({ en: "Fetched ", sv: "Hämtad " })}{fetchedAt.toLocaleTimeString()}</span>}
          <Button variant="outline" size="sm" onClick={() => void load()}>
            <RefreshCw /> {t({ en: "Refresh", sv: "Uppdatera" })}
          </Button>
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertTitle>{t({ en: "Could not load progress", sv: "Kunde inte läsa framsteg" })}</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {!data && !error && <p className="text-sm text-muted-foreground">{t({ en: "Loading...", sv: "Laddar..." })}</p>}

      {data && p && (
        <>
          <Card>
            <CardHeader>
              <CardTitle>{t({ en: "Phases", sv: "Faser" })}</CardTitle>
            </CardHeader>
            <CardContent><PhaseStepper phases={p.phases} /></CardContent>
          </Card>

          {p.gate && (
            <Card size="sm">
              <CardHeader>
                <CardTitle className="flex flex-wrap items-center gap-2">
                  {p.gate.name}
                  <Badge variant={p.gate.status === "passed" ? "default" : "outline"}>{p.gate.status}</Badge>
                </CardTitle>
                {p.gate.decisions && <CardDescription>{t({ en: "Decisions: ", sv: "Beslut: " })}{p.gate.decisions}</CardDescription>}
              </CardHeader>
              {p.gate.pending.length > 0 && (
                <CardContent className="text-sm">
                  <span className="text-muted-foreground">{t({ en: "Still pending: ", sv: "Väntar fortfarande: " })}</span>
                  {p.gate.pending.join(", ")}
                </CardContent>
              )}
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>{t({ en: "Tokens", sv: "Tokens" })}</CardTitle>
              <CardDescription>
                {t({
                  en: "Sub-agent figures are actual values reported by the harness. Main-session figures are my own estimates because no exact meter is exposed. Steps with mixed figures count as estimates.",
                  sv: "Siffror från underagenter är faktiska värden från körmiljön. Siffror från huvudsessionen är egna uppskattningar eftersom ingen exakt mätare finns. Steg med blandade siffror räknas som uppskattningar.",
                })}
              </CardDescription>
            </CardHeader>
            <CardContent><TokenPanel data={p} /></CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t({ en: "Cost of questions", sv: "Kostnad för frågor" })}</CardTitle>
              <CardDescription>{t({ en: "Steps where the user was asked something.", sv: "Steg där användaren fick en fråga." })}</CardDescription>
            </CardHeader>
            <CardContent><QuestionsTable steps={questionSteps(p.steps)} /></CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t({ en: "Decision log", sv: "Beslutslogg" })}</CardTitle>
              <CardDescription>{t({ en: "Read from docs/DECISIONS.md.", sv: "Läst från docs/DECISIONS.md." })}</CardDescription>
            </CardHeader>
            <CardContent><DecisionCards decisions={data.decisions} /></CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t({ en: "All steps", sv: "Alla steg" })}</CardTitle>
              <CardDescription>{t({ en: "A tilde (~) marks an estimate. A dash means no figure.", sv: "Tilde (~) markerar en uppskattning. Streck betyder att siffra saknas." })}</CardDescription>
            </CardHeader>
            <CardContent><StepsTable steps={p.steps} /></CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
