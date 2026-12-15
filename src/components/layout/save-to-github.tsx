"use client";
import { useCallback, useEffect, useState } from "react";
import { Check, CloudUpload, Loader2, X } from "lucide-react";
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
  /** The full git message of a failed save, shown in a panel because it is too long for the button. */
  const [failure, setFailure] = useState<string | null>(null);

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
      if (r.ok) setMsg(r.message);
      else setFailure(r.message);
    } catch (e) {
      setFailure((e as Error).message);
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
    <>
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
      {failure && (
        <div role="alert" className="fixed top-16 right-4 z-[1200] w-[min(36rem,calc(100vw-2rem))] rounded-lg border border-destructive/60 bg-background p-3 shadow-lg">
          <div className="flex items-start justify-between gap-2">
            <p className="font-medium text-destructive">Save to GitHub failed</p>
            <button onClick={() => setFailure(null)} aria-label="Close">
              <X className="size-4" />
            </button>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Your changes are safe on this computer{s && s.ahead > 0 ? " and already committed" : ""}. Press the button again to retry. If it keeps failing, send this message to Claude.
          </p>
          <pre className="mt-2 max-h-48 overflow-auto rounded bg-muted p-2 text-xs whitespace-pre-wrap">{failure}</pre>
        </div>
      )}
    </>
  );
}
