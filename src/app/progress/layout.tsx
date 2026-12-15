import { notFound } from "next/navigation";
import { READ_ONLY } from "@/lib/read-only";

/** Only on your computer. The online copy answers "not found" (decision D017). */
export default function LocalOnlyLayout({ children }: { children: React.ReactNode }) {
  if (READ_ONLY) notFound();
  return children;
}
