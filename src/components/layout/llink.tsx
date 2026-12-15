"use client";
import Link from "next/link";
import { useLang } from "@/lib/i18n";

/** next/link that keeps the /fa prefix on Farsi pages (decision D023). */
export function LLink({ href, ...rest }: React.ComponentProps<typeof Link> & { href: string }) {
  const { href: h } = useLang();
  return <Link href={h(href)} {...rest} />;
}
