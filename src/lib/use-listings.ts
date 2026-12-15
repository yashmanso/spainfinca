"use client";
import { useCallback, useEffect, useState } from "react";
import type { Listing } from "@/lib/types";

export function useListings() {
  const [listings, setListings] = useState<Listing[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(async () => {
    try {
      const r = await fetch("/api/listings", { cache: "no-store" });
      setListings((await r.json()) as Listing[]);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);
  useEffect(() => {
    const t = setTimeout(() => void reload(), 0);
    return () => clearTimeout(t);
  }, [reload]);
  return { listings, error, reload };
}
