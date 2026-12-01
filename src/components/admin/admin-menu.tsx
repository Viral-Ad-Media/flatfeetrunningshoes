"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { Icon } from "./icons";

export type MenuEntry = { label: string; href: string; icon: string; match: string[]; sub: { label: string; href: string }[]; badge?: number };

export function AdminMenu({ items }: { items: MenuEntry[] }) {
  const pathname = usePathname() ?? "/admin/";
  // Close the mobile menu after navigating.
  useEffect(() => {
    document.querySelector(".wp-admin")?.classList.remove("menu-open");
  }, [pathname]);
  const isCurrent = (m: MenuEntry) =>
    m.match.some((p) => (p === "/admin/" ? pathname === "/admin/" || pathname === "/admin" : pathname.startsWith(p)));
  return (
    <>
      <div id="adminmenuback" />
      <div id="adminmenuwrap">
        <ul id="adminmenu" role="navigation" aria-label="Main menu">
          {items.map((m, i) =>
            m.label === "-" ? (
              <li key={`sep-${i}`} className="wp-menu-separator" aria-hidden />
            ) : (
              <li key={m.href} className={isCurrent(m) ? "current" : ""}>
                <Link href={m.href} className="menu-top">
                  <Icon name={m.icon} />
                  <span className="wp-menu-name">
                    {m.label}
                    {m.badge ? <span className="awaiting-mod">{m.badge}</span> : null}
                  </span>
                </Link>
                {m.sub.length > 0 && (
                  <ul className="wp-submenu">
                    {m.sub.map((s) => (
                      <li key={s.href}>
                        <Link href={s.href} className={pathname === s.href || pathname === s.href.replace(/\/$/, "") ? "current" : ""}>
                          {s.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ),
          )}
        </ul>
      </div>
    </>
  );
}

export function MenuToggle() {
  return (
    <button
      type="button"
      className="ab-item ab-burger"
      aria-label="Menu"
      style={{ background: "none", border: 0, color: "inherit", cursor: "pointer" }}
      onClick={() => document.querySelector(".wp-admin")?.classList.toggle("menu-open")}
    >
      <Icon name="menu" className="h-5 w-5 fill-current" />
    </button>
  );
}
