/** Downloads a listing page directly. Large portals such as idealista usually refuse (anti-bot), smaller sites usually allow it. */
export type FetchResult = { ok: true; html: string } | { ok: false; reason: string };

export async function fetchPage(url: string): Promise<FetchResult> {
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
        "Accept-Language": "en,es;q=0.8",
        Accept: "text/html",
      },
      signal: AbortSignal.timeout(20_000),
    });
    const html = await res.text();
    const blocked = res.status === 403 || res.status === 429 || /captcha|datadome|access denied|are you a robot/i.test(html.slice(0, 5000));
    if (!res.ok || blocked) return { ok: false, reason: `the site refused an automatic download (HTTP ${res.status})` };
    return { ok: true, html };
  } catch (e) {
    return { ok: false, reason: `the page could not be downloaded (${(e as Error).message})` };
  }
}
