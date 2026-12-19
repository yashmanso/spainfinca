"use client";
import { useTheme } from "next-themes";
import type { Verdict } from "@/lib/types";
import { verdictOf } from "@/lib/format";

/** The verdict colour for the current theme (decision D027). Dark is the default before the theme is known. */
export function useVerdictColor() {
  const { resolvedTheme } = useTheme();
  const dark = resolvedTheme !== "light";
  return (v: Verdict) => (dark ? verdictOf(v).color.dark : verdictOf(v).color.light);
}
