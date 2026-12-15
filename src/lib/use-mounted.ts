"use client";
import { useSyncExternalStore } from "react";

const noop = () => () => {};
/** False on the server and during hydration, true afterwards. Avoids setState inside an effect. */
export function useMounted(): boolean {
  return useSyncExternalStore(noop, () => true, () => false);
}
