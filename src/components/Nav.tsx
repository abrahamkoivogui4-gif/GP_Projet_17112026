"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = { href: string; label: string; count?: number; live?: "messages" };

/** Événement envoyé par la discussion quand des messages viennent d'être lus. */
export const MESSAGES_READ_EVENT = "lilalink:messages-lus";

/** Badge rouge des messages non lus, tenu à jour sans recharger la page. */
function UnreadBadge({ initial }: { initial: number }) {
  const [n, setN] = useState(initial);
  const path = usePathname();

  useEffect(() => setN(initial), [initial]);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/messages/non-lus", { cache: "no-store" });
      if (res.ok) setN((await res.json()).n);
    } catch {
      /* réseau indisponible : on garde la valeur */
    }
  }, []);

  useEffect(() => {
    load();
  }, [path, load]);

  useEffect(() => {
    const t = setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, 20000);
    window.addEventListener(MESSAGES_READ_EVENT, load);
    document.addEventListener("visibilitychange", load);
    return () => {
      clearInterval(t);
      window.removeEventListener(MESSAGES_READ_EVENT, load);
      document.removeEventListener("visibilitychange", load);
    };
  }, [load]);

  if (!n) return null;
  return (
    <span className="count unread" aria-label={`${n} message${n > 1 ? "s" : ""} non lu${n > 1 ? "s" : ""}`}>
      {n > 99 ? "99+" : n}
    </span>
  );
}

export function Nav({ items }: { items: NavItem[] }) {
  const path = usePathname();
  const active = (href: string) => (href === "/" ? path === "/" || path.startsWith("/trajets") : path.startsWith(href));
  return (
    <nav className="nav" aria-label="Menu principal">
      {items.map((i) => (
        <Link key={i.href} href={i.href} aria-current={active(i.href) ? "page" : undefined}>
          {i.label}
          {i.live === "messages" ? <UnreadBadge initial={i.count ?? 0} /> : i.count ? <span className="count">{i.count}</span> : null}
        </Link>
      ))}
    </nav>
  );
}

export function SubNav({ items }: { items: { href: string; label: string }[] }) {
  const path = usePathname();
  return (
    <div className="subnav">
      {items.map((i) => (
        <Link key={i.href} href={i.href} aria-current={path === i.href ? "page" : undefined}>
          {i.label}
        </Link>
      ))}
    </div>
  );
}
