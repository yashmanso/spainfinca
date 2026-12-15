"use client";
import { useLang } from "@/lib/i18n";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { fmtTokens } from "./format";
import type { ProgressStep } from "@/app/api/progress/parse";

export function StepsTable({ steps }: { steps: ProgressStep[] }) {
  const { lang, t } = useLang();
  if (steps.length === 0) return <p className="text-sm text-muted-foreground">{t({ en: "No steps recorded yet.", sv: "Inga steg har registrerats ännu." })}</p>;
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>#</TableHead>
          <TableHead>{t({ en: "Phase", sv: "Fas" })}</TableHead>
          <TableHead>{t({ en: "Action", sv: "Åtgärd" })}</TableHead>
          <TableHead className="text-right">{t({ en: "Tokens", sv: "Tokens" })}</TableHead>
          <TableHead>{t({ en: "Note", sv: "Anteckning" })}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {steps.map((s, i) => (
          <TableRow key={i}>
            <TableCell className="align-top text-muted-foreground">{i + 1}</TableCell>
            <TableCell className="align-top"><Badge variant="outline">{s.phase}</Badge></TableCell>
            <TableCell className="max-w-md align-top whitespace-normal">{s.action}</TableCell>
            <TableCell className="text-right align-top tabular-nums">{fmtTokens(lang, s.tokens, s.kind !== "actual")}</TableCell>
            <TableCell className="max-w-sm align-top whitespace-normal text-xs text-muted-foreground">{s.note ?? ""}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export function QuestionsTable({ steps }: { steps: ProgressStep[] }) {
  const { lang, t } = useLang();
  if (steps.length === 0) return <p className="text-sm text-muted-foreground">{t({ en: "No questions have been asked yet.", sv: "Inga frågor har ställts ännu." })}</p>;
  const total = steps.reduce((a, s) => a + (s.tokens ?? 0), 0);
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t({ en: "Phase", sv: "Fas" })}</TableHead>
          <TableHead>{t({ en: "Question", sv: "Fråga" })}</TableHead>
          <TableHead className="text-right">{t({ en: "Tokens", sv: "Tokens" })}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {steps.map((s, i) => (
          <TableRow key={i}>
            <TableCell className="align-top"><Badge variant="outline">{s.phase}</Badge></TableCell>
            <TableCell className="whitespace-normal align-top">{s.action}</TableCell>
            <TableCell className="text-right align-top tabular-nums">{fmtTokens(lang, s.tokens, s.kind !== "actual")}</TableCell>
          </TableRow>
        ))}
        <TableRow>
          <TableCell />
          <TableCell className="font-medium">{t({ en: "Total", sv: "Summa" })}</TableCell>
          <TableCell className="text-right font-medium tabular-nums">{fmtTokens(lang, total, true)}</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  );
}
