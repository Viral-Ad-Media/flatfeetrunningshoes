"use client";

import { useEffect, useState } from "react";

type Heading = { id: string; text: string };

function useActiveHeading(ids: string[]) {
  const [active, setActive] = useState(ids[0] ?? "");
  useEffect(() => {
    const els = ids.map((id) => document.getElementById(id)).filter((e): e is HTMLElement => Boolean(e));
    if (!els.length) return;
    const observer = new IntersectionObserver(
      () => {
        // The active heading is the last one that has scrolled past the top third of the screen.
        const line = window.innerHeight * 0.3;
        let current = els[0].id;
        for (const el of els) if (el.getBoundingClientRect().top <= line) current = el.id;
        setActive(current);
      },
      { rootMargin: "0px 0px -60% 0px", threshold: [0, 1] },
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [ids]);
  return active;
}

/** Sticky desktop table of contents that highlights the section being read. */
export function TocRail({ items }: { items: Heading[] }) {
  const active = useActiveHeading(items.map((i) => i.id));
  return (
    <nav aria-label="On this page" className="sticky top-24">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-muted">On this page</p>
      <ol className="mt-4 space-y-0.5 border-l-2 border-line">
        {items.map((h, i) => {
          const on = h.id === active;
          return (
            <li key={h.id}>
              <a
                href={`#${h.id}`}
                aria-current={on ? "location" : undefined}
                className={`-ml-0.5 flex gap-2.5 border-l-2 py-1.5 pl-4 text-[13px] leading-snug transition ${
                  on ? "border-coral font-semibold text-navy" : "border-transparent text-muted hover:text-ink"
                }`}
              >
                <span className={`tabular-nums ${on ? "text-coral" : "text-muted/60"}`}>{String(i + 1).padStart(2, "0")}</span>
                <span>{h.text}</span>
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Collapsible table of contents shown above the article on smaller screens. */
export function TocInline({ items }: { items: Heading[] }) {
  return (
    <details className="group mb-10 rounded-2xl border border-line bg-sky/50 lg:hidden">
      <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 text-sm font-semibold text-navy">
        <span>
          On this page <span className="font-normal text-muted">· {items.length} sections</span>
        </span>
        <span aria-hidden className="text-lg transition group-open:rotate-45">+</span>
      </summary>
      <ol className="space-y-1 px-5 pb-5 text-sm">
        {items.map((h, i) => (
          <li key={h.id}>
            <a href={`#${h.id}`} className="flex gap-3 py-1 text-ink/80 hover:text-coral">
              <span className="tabular-nums text-coral">{String(i + 1).padStart(2, "0")}</span>
              {h.text}
            </a>
          </li>
        ))}
      </ol>
    </details>
  );
}
