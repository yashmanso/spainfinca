"use client";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SaveToGithub } from "@/components/layout/save-to-github";
import { READ_ONLY } from "@/lib/read-only";
import { stripLang, useLang } from "@/lib/i18n";
import { LLink } from "@/components/layout/llink";
import { useMounted } from "@/lib/use-mounted";
import { cn } from "@/lib/utils";

const ALL_TABS = [
  { href: "/", label: { en: "Map", fa: "نقشه" } },
  { href: "/compare", label: { en: "Compare", fa: "مقایسه" } },
  { href: "/prices", label: { en: "Prices", fa: "قیمت‌ها" } },
  { href: "/visits", label: { en: "Visits", fa: "بازدیدها" } },
  { href: "/import", label: { en: "Add listing" }, localOnly: true },
  { href: "/guide", label: { en: "Laws & taxes", fa: "قوانین و مالیات" } },
  { href: "/decisions", label: { en: "Decisions" }, localOnly: true },
  { href: "/progress", label: { en: "Progress" }, localOnly: true },
];
// Add listing, Decisions and Progress only work or matter on your computer, so the online copy leaves them out (decisions D017, D025).
const TABS = ALL_TABS.filter((t) => !(READ_ONLY && t.localOnly));

export function SiteHeader() {
  const pathname = stripLang(usePathname());
  const { t } = useLang();
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useMounted();
  const dark = !mounted || resolvedTheme === "dark";
  const active = (href: string) => (href === "/" ? pathname === "/" || pathname.startsWith("/listing") : pathname.startsWith(href));

  return (
    <header className="sticky top-0 z-[1100] border-b bg-background/90 backdrop-blur print:hidden">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 lg:h-14 lg:flex-nowrap lg:py-0">
        <LLink href="/" className="font-semibold tracking-tight whitespace-nowrap" dir="ltr">
          Spain Finca Finder
        </LLink>
        <nav aria-label={t({ en: "Main", fa: "منوی اصلی" })} className="order-last flex w-full flex-wrap items-center gap-1 text-sm lg:order-none lg:w-auto lg:flex-1 lg:flex-nowrap">
          {TABS.map((tab) => (
            <LLink
              key={tab.href}
              href={tab.href}
              aria-current={active(tab.href) ? "page" : undefined}
              className={cn(
                "rounded-md px-2.5 py-1.5 whitespace-nowrap transition-colors hover:bg-muted sm:px-3",
                active(tab.href) ? "bg-muted font-medium" : "text-muted-foreground",
              )}
            >
              {t(tab.label)}
            </LLink>
          ))}
        </nav>
        <div className="ms-auto flex items-center gap-2">
          {READ_ONLY ? (
            <span className="rounded-md border border-amber-500/50 px-2 py-1 text-xs text-amber-500" title={t({ en: "Add and edit houses in the app on your computer", fa: "خانه‌ها را در برنامهٔ روی رایانه‌تان اضافه و ویرایش کنید" })}>
              <span className="sm:hidden">{t({ en: "Read-only", fa: "فقط‌خواندنی" })}</span>
              <span className="hidden sm:inline">{t({ en: "Read-only online copy", fa: "نسخهٔ آنلاین فقط‌خواندنی" })}</span>
            </span>
          ) : (
            <SaveToGithub />
          )}
          {/* The running version, so you can compare it with the latest commit on GitHub (decision D018). */}
          <span className="hidden text-xs text-muted-foreground tabular-nums md:inline" title={`Built ${process.env.NEXT_PUBLIC_BUILD_TIME}`}>
            v {process.env.NEXT_PUBLIC_BUILD_COMMIT}
          </span>
          <Button variant="outline" size="icon" onClick={() => setTheme(dark ? "light" : "dark")} aria-label={t({ en: "Toggle dark mode", fa: "تغییر حالت تیره" })}>
            {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </Button>
        </div>
      </div>
    </header>
  );
}
