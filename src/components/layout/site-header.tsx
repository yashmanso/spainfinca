"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SaveToGithub } from "@/components/layout/save-to-github";
import { useMounted } from "@/lib/use-mounted";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/", label: "Map" },
  { href: "/compare", label: "Compare" },
  { href: "/import", label: "Add listing" },
  { href: "/guide", label: "Laws & taxes" },
  { href: "/decisions", label: "Decisions" },
  { href: "/progress", label: "Progress" },
];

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
          <SaveToGithub />
          <Button variant="outline" size="icon" onClick={() => setTheme(dark ? "light" : "dark")} aria-label="Toggle dark mode">
            {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </Button>
        </div>
      </div>
    </header>
  );
}
