import type { Metadata } from "next";
import { headers } from "next/headers";
import localFont from "next/font/local";
import "leaflet/dist/leaflet.css";
import "./globals.css";
import { Providers } from "@/components/providers";
import { SiteHeader } from "@/components/layout/site-header";
import { LangProvider, type Lang } from "@/lib/i18n";

// Persian font, bundled in the project (SIL Open Font License, see fonts/Vazirmatn-OFL.txt). Used only on Farsi pages.
const vazirmatn = localFont({ src: "./fonts/Vazirmatn-wght.woff2", weight: "100 900", display: "swap", variable: "--font-fa" });

export const metadata: Metadata = {
  title: "Spain Finca Finder",
  description: "Collect, map and compare houses for sale in southern Spain, with the laws and taxes that apply.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Set by src/proxy.ts for addresses that start with /fa (decision D023).
  const lang: Lang = (await headers()).get("x-lang") === "fa" ? "fa" : "en";
  return (
    <html lang={lang} dir={lang === "fa" ? "rtl" : "ltr"} suppressHydrationWarning className={`h-full antialiased ${vazirmatn.variable}`}>
      <body className="flex min-h-full flex-col bg-background text-foreground" style={lang === "fa" ? { fontFamily: "var(--font-fa), sans-serif" } : undefined}>
        <LangProvider lang={lang}>
          <Providers>
            <SiteHeader />
            <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">{children}</main>
          </Providers>
        </LangProvider>
      </body>
    </html>
  );
}
