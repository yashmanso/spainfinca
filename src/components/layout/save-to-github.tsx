"use client";
import { useCallback, useEffect, useState } from "react";
import { Check, CloudUpload, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface Status {
  added: string[];
  changed: string[];
  removed: string[];
  ahead: number;
  error?: string;
}

/** Event other components fire after they change data, so the count refreshes at once. */
export const DATA_CHANGED = "spainfinca:data-changed";
export const notifyDataChanged = () => window.dispatchEvent(new Event(DATA_CHANGED));

/**
 * Shows how many listings have unsaved changes and commits + pushes them on click (decision D003).
 * Saving is manual so you decide when a batch of changes becomes a commit.
 */
export function SaveToGithub() {
  const [s, setS] = useState<Status | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setS(await (await fetch("/api/git", { cache: "no-store" })).json());
    } catch {
      setS(null);
    }
  }, []);

  useEffect(() => {
    const first = setTimeout(() => void load(), 0);
    const id = setInterval(() => void load(), 20_000);
    window.addEventListener(DATA_CHANGED, load);
    return () => {
      clearTimeout(first);
      clearInterval(id);
      window.removeEventListener(DATA_CHANGED, load);
    };
  }, [load]);

  const pending = s ? s.added.length + s.changed.length + s.removed.length : 0;
  const dirty = pending > 0 || (s?.ahead ?? 0) > 0;

  async function save() {
    setBusy(true);
    setMsg(null);
    try {
      const r = (await (await fetch("/api/git", { method: "POST" })).json()) as { ok: boolean; message: string };
      setMsg(r.message);
    } catch (e) {
      setMsg((e as Error).message);
    }
    setBusy(false);
    void load();
    setTimeout(() => setMsg(null), 6000);
  }

  const detail = s
    ? s.error
      ? `Git problem: ${s.error}`
      : dirty
        ? [s.added.length && `${s.added.length} new`, s.changed.length && `${s.changed.length} changed`, s.removed.length && `${s.removed.length} deleted`, s.ahead && `${s.ahead} commit(s) not pushed`]
            .filter(Boolean)
            .join(", ")
        : "Everything is saved on GitHub."
    : "Checking...";

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button variant={dirty ? "default" : "outline"} size="sm" onClick={save} disabled={busy || !dirty} aria-label="Save to GitHub" />
        }
      >
        {busy ? <Loader2 className="animate-spin" /> : dirty ? <CloudUpload /> : <Check />}
        <span className="hidden sm:inline">{msg ?? (dirty ? `Save to GitHub${pending ? ` (${pending})` : ""}` : "Saved")}</span>
      </TooltipTrigger>
      <TooltipContent>{msg ?? detail}</TooltipContent>
    </Tooltip>
  );
}
