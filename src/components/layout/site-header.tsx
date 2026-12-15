"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SaveToGithub } from "@/components/layout/save-to-github";
import { READ_ONLY } from "@/lib/read-only";
import { useMounted } from "@/lib/use-mounted";
import { cn } from "@/lib/utils";

const ALL_TABS = [
  { href: "/", label: "Map" },
  { href: "/compare", label: "Compare" },
  { href: "/prices", label: "Prices" },
  { href: "/import", label: "Add listing" },
  { href: "/guide", label: "Laws & taxes" },
  { href: "/decisions", label: "Decisions", localOnly: true },
  { href: "/progress", label: "Progress", localOnly: true },
];
// Decisions and Progress are about building the app, so the online copy leaves them out (decision D017).
const TABS = ALL_TABS.filter((t) => !(READ_ONLY && t.localOnly));

export function SiteHeader() {
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useMounted();
  const dark = !mounted || resolvedTheme === "dark";
  const active = (href: string) => (href === "/" ? pathname === "/" || pathname.startsWith("/listing") : pathname.startsWith(href));

  return (
    <header className="sticky top-0 z-[1100] border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 lg:h-14 lg:flex-nowrap lg:py-0">
        <Link href="/" className="font-semibold tracking-tight whitespace-nowrap">
          Spain Finca Finder
        </Link>
        <nav aria-label="Main" className="order-last flex w-full items-center gap-1 overflow-x-auto text-sm lg:order-none lg:w-auto lg:flex-1">
          {TABS.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              aria-current={active(t.href) ? "page" : undefined}
              className={cn(
                "rounded-md px-3 py-1.5 whitespace-nowrap transition-colors hover:bg-muted",
                active(t.href) ? "bg-muted font-medium" : "text-muted-foreground",
              )}
            >
              {t.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {READ_ONLY ? (
            <span className="rounded-md border border-amber-500/50 px-2 py-1 text-xs text-amber-500" title="Add and edit houses in the app on your computer">
              Read-only online copy
            </span>
          ) : (
            <SaveToGithub />
          )}
          {/* The running version, so you can compare it with the latest commit on GitHub (decision D018). */}
          <span className="hidden text-xs text-muted-foreground tabular-nums md:inline" title={`Built ${process.env.NEXT_PUBLIC_BUILD_TIME}`}>
            v {process.env.NEXT_PUBLIC_BUILD_COMMIT}
          </span>
          <Button variant="outline" size="icon" onClick={() => setTheme(dark ? "light" : "dark")} aria-label="Toggle dark mode">
            {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </Button>
        </div>
      </div>
    </header>
  );
}
