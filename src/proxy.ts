import { NextResponse, type NextRequest } from "next/server";

/**
 * Farsi pages (decision D023). /fa, /fa/prices, /fa/listing/<id> ... are served by the normal pages.
 * The address in the browser keeps /fa, and the x-lang header tells the layout to render in Farsi, right to left.
 */
export function proxy(request: NextRequest) {
  const url = request.nextUrl.clone();
  url.pathname = url.pathname === "/fa" ? "/" : url.pathname.slice(3);
  const headers = new Headers(request.headers);
  headers.set("x-lang", "fa");
  return NextResponse.rewrite(url, { request: { headers } });
}

export const config = { matcher: ["/fa", "/fa/:path*"] };
