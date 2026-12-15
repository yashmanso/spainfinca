"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Bookmark, ClipboardPaste, Link2, Loader2 } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ReviewForm } from "@/components/import/review-form";
import type { Listing, ParsedListing } from "@/lib/types";
import { bookmarkletCode } from "@/lib/bookmarklet";
import { LOCAL_ORIGIN, READ_ONLY } from "@/lib/read-only";
import { useLang } from "@/lib/i18n";

interface Draft {
  token: string;
  parsed: ParsedListing;
  existing: Listing | null;
}

function BookmarkletLink() {
  const ref = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    // React refuses javascript: addresses in JSX, so the address is set directly on the element.
    // The online copy cannot save, so a bookmark dragged from there sends to the app on your computer.
    ref.current?.setAttribute("href", bookmarkletCode(READ_ONLY ? LOCAL_ORIGIN : window.location.origin));
  }, []);
  return (
    <a
      ref={ref}
      onClick={(e) => e.preventDefault()}
      className="inline-flex cursor-grab items-center gap-2 rounded-lg border-2 border-dashed border-primary px-4 py-2 font-medium"
    >
      <Bookmark className="size-4" /> <span dir="ltr">Send to Finca Finder</span>
    </a>
  );
}

/** What the Add listing tab shows on the online copy (decision D014). Translated for /fa (decision D023). */
function ReadOnlyImport({ fromBookmark }: { fromBookmark: boolean }) {
  const { t } = useLang();
  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">{t({ en: "Add or update a listing", fa: "افزودن یا به‌روزرسانی آگهی" })}</h1>
      {fromBookmark && (
        <Alert variant="destructive">
          <AlertTitle>{t({ en: "Your bookmark points at the online copy, which cannot save", fa: "نشانک شما به نسخهٔ آنلاین اشاره می‌کند که نمی‌تواند ذخیره کند" })}</AlertTitle>
          <AlertDescription>
            {t({ en: "Replace it with the new bookmark below. It sends listings to the app on your computer.", fa: "آن را با نشانک تازهٔ زیر عوض کنید. این نشانک آگهی‌ها را به برنامهٔ روی رایانه‌تان می‌فرستد." })}
          </AlertDescription>
        </Alert>
      )}
      <Card>
        <CardHeader>
          <CardTitle>{t({ en: "Houses are added on your computer", fa: "خانه‌ها روی رایانهٔ شما اضافه می‌شوند" })}</CardTitle>
          <CardDescription>
            {t({
              en: "This online copy is read-only. It shows the houses, the map and the guides from GitHub and updates after each Save to GitHub.",
              fa: "این نسخهٔ آنلاین فقط‌خواندنی است. خانه‌ها، نقشه و راهنماها را از گیت‌هاب نشان می‌دهد و پس از هر «ذخیره در گیت‌هاب» به‌روز می‌شود.",
            })}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <ol className="list-decimal space-y-1 ps-5">
            <li>{t({ en: "Delete the old “Send to Finca Finder” bookmark (right-click it, then Delete).", fa: "نشانک قدیمی «Send to Finca Finder» را پاک کنید (کلیک راست، سپس Delete)." })}</li>
            <li>{t({ en: `Drag this new button to your bookmarks bar. It always sends to ${LOCAL_ORIGIN}.`, fa: `این دکمهٔ تازه را به نوار نشانک‌ها بکشید. همیشه به ${LOCAL_ORIGIN} می‌فرستد.` })}</li>
          </ol>
          <BookmarkletLink />
          <ol start={3} className="list-decimal space-y-1 ps-5">
            <li>
              {t({ en: "On your computer, open a terminal in the project folder and run", fa: "روی رایانه‌تان، ترمینال را در پوشهٔ پروژه باز کنید و این را اجرا کنید:" })}{" "}
              <code className="rounded bg-muted px-1" dir="ltr">npm run serve</code>
            </li>
            <li>{t({ en: `Open a listing on idealista and click the bookmark. The review form opens at ${LOCAL_ORIGIN}.`, fa: `یک آگهی را در ایدئالیستا باز کنید و روی نشانک بزنید. فرم بررسی در ${LOCAL_ORIGIN} باز می‌شود.` })}</li>
            <li>{t({ en: "After saving, press Save to GitHub. This online copy shows the house a minute or two later.", fa: "پس از ذخیره، «Save to GitHub» را بزنید. این نسخهٔ آنلاین یکی دو دقیقه بعد خانه را نشان می‌دهد." })}</li>
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}

function ImportInner() {
  const search = useSearchParams();
  const pending = search.get("pending");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState("");
  const [pasteUrl, setPasteUrl] = useState("");
  const [paste, setPaste] = useState("");

  useEffect(() => {
    if (!pending) return;
    let cancelled = false;
    void (async () => {
      const r = await fetch(`/api/import/pending/${pending}`, { cache: "no-store" });
      const j = await r.json();
      if (cancelled) return;
      if (!r.ok) setErr(j.error);
      else setDraft(j as Draft);
    })();
    return () => {
      cancelled = true;
    };
  }, [pending]);

  async function post(path: string, body: unknown) {
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json();
      if (j.error) throw new Error(j.error);
      setDraft(j as Draft);
      window.history.replaceState(null, "", `/import?pending=${j.token}`);
    } catch (e) {
      setErr((e as Error).message);
    }
    setBusy(false);
  }

  if (READ_ONLY) return <ReadOnlyImport fromBookmark={search.get("bookmark") === "online"} />;
  if (draft) return <ReviewForm key={draft.token} {...draft} />;
  if (pending && !err) return <p className="text-sm text-muted-foreground">Loading the page you sent...</p>;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Add or update a listing</h1>
        <p className="text-sm text-muted-foreground">
          Sending a listing you already saved updates it. Price and other changes are recorded in its history.
        </p>
      </div>
      {err && (
        <Alert variant="destructive">
          <AlertTitle>That did not work</AlertTitle>
          <AlertDescription>{err}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bookmark className="size-4" /> 1. Bookmarklet (best for idealista)
          </CardTitle>
          <CardDescription>
            Idealista blocks automatic downloads, so the page is sent from your own browser. Set this up once.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <ol className="list-decimal space-y-1 pl-5">
            <li>Show your bookmarks bar (Chrome and Edge: Ctrl/Cmd + Shift + B. Safari: View, Show Favourites Bar).</li>
            <li>Drag this button onto the bookmarks bar.</li>
          </ol>
          <BookmarkletLink />
          <ol start={3} className="list-decimal space-y-1 pl-5">
            <li>Open a listing on idealista (or any property site) and wait until it has loaded.</li>
            <li>Click “Send to Finca Finder” in the bookmarks bar. A new tab opens here with the review form.</li>
            <li>To check for updates later, open the listing again and click the bookmark again.</li>
          </ol>
          <p className="text-muted-foreground">
            The app must be running (npm run serve) for the bookmark to work. If nothing happens, use option 3.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Link2 className="size-4" /> 2. Paste a link (works for many smaller agency sites)
          </CardTitle>
          <CardDescription>The app tries to download the page itself. Idealista refuses this, and the app will tell you so.</CardDescription>
        </CardHeader>
        <CardContent className="flex gap-2">
          <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." />
          <Button onClick={() => post("/api/import/url", { url })} disabled={busy || !url}>
            {busy ? <Loader2 className="animate-spin" /> : null} Fetch
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ClipboardPaste className="size-4" /> 3. Paste the page (always works)
          </CardTitle>
          <CardDescription>
            On the listing page press Ctrl/Cmd + A, then Ctrl/Cmd + C, and paste below together with the link. Pasted text gives fewer details than the bookmarklet (no map position or photos), and you can fill in the rest by hand.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="grid grid-cols-1 gap-1">
            <Label htmlFor="purl">Listing link</Label>
            <Input id="purl" value={pasteUrl} onChange={(e) => setPasteUrl(e.target.value)} placeholder="https://www.idealista.com/en/inmueble/..." />
          </div>
          <div className="grid grid-cols-1 gap-1">
            <Label htmlFor="ptext">Page text or HTML</Label>
            <Textarea id="ptext" rows={6} value={paste} onChange={(e) => setPaste(e.target.value)} />
          </div>
          <Button
            onClick={() => post("/api/import/page", /<html|<body|<div/i.test(paste) ? { url: pasteUrl, html: paste } : { url: pasteUrl, text: paste })}
            disabled={busy || !pasteUrl || !paste}
          >
            Read page
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

export default function ImportPage() {
  return (
    <Suspense>
      <ImportInner />
    </Suspense>
  );
}
