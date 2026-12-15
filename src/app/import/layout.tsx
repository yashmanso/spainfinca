import { notFound } from "next/navigation";
import { READ_ONLY } from "@/lib/read-only";

/** Adding listings works only on your computer. The online copy answers "not found" (decision D025). */
export default function ImportLayout({ children }: { children: React.ReactNode }) {
  if (READ_ONLY) notFound();
  return children;
}
