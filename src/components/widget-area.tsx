import Image from "next/image";
import Link from "next/link";
import { getAllPosts, getCategories } from "@/lib/content";
import { getProductsByIds } from "@/lib/products";
import { getWidgets, type Widget, type WidgetArea as Area } from "@/lib/settings";

/** Renders the widgets set under Appearance > Widgets for one area. Renders nothing when the area is empty. */
export async function WidgetArea({ area, className = "", dark = false }: { area: Area; className?: string; dark?: boolean }) {
  const widgets = await getWidgets(area);
  if (!widgets.length) return null;
  return (
    <div className={className}>
      {widgets.map((w) => (
        <section key={w.id} className={`mb-8 ${dark ? "text-white/80" : "text-ink/80"}`}>
          {w.title && <h2 className={`mb-3 text-sm font-semibold uppercase tracking-wider ${dark ? "text-white" : "text-navy"}`}>{w.title}</h2>}
          <WidgetBody w={w} dark={dark} />
        </section>
      ))}
    </div>
  );
}

const linkCls = (dark: boolean) => (dark ? "hover:text-white" : "hover:text-coral");

async function WidgetBody({ w, dark }: { w: Widget; dark: boolean }) {
  switch (w.type) {
    case "text":
      return <p className="whitespace-pre-line text-sm leading-relaxed">{w.text}</p>;
    case "recent-posts": {
      const list = (await getAllPosts()).slice(0, Math.max(1, Math.min(10, w.count || 5)));
      return (
        <ul className="space-y-2 text-sm">
          {list.map((p) => (
            <li key={p.slug}>
              <Link href={`/${p.slug}/`} className={linkCls(dark)}>{p.title}</Link>
            </li>
          ))}
        </ul>
      );
    }
    case "categories": {
      const list = (await getCategories()).filter((c) => !c.parent);
      return (
        <ul className="space-y-2 text-sm">
          {list.map((c) => (
            <li key={c.key}>
              <Link href={`/${c.path}/`} className={linkCls(dark)}>{c.title}</Link>
            </li>
          ))}
        </ul>
      );
    }
    case "links":
      return (
        <ul className="space-y-2 text-sm">
          {w.links.map((l, i) => (
            <li key={i}>
              <Link href={l.href} className={linkCls(dark)}>{l.label}</Link>
            </li>
          ))}
        </ul>
      );
    case "product": {
      const [p] = await getProductsByIds([w.productId]);
      if (!p) return null;
      return (
        <a href={p.url} target="_blank" rel="sponsored nofollow noopener" className="block rounded-2xl border border-line bg-white p-4 text-ink transition hover:shadow-md">
          {p.image && (
            <span className="relative block aspect-square">
              <Image src={p.image} alt={p.imageAlt ?? p.name} fill sizes="240px" className="object-contain" unoptimized={!p.image.startsWith("/")} />
            </span>
          )}
          {p.badge && <span className="mt-3 inline-block rounded-full bg-coral px-2 py-0.5 text-xs font-semibold text-white">{p.badge}</span>}
          <span className="mt-2 block font-semibold text-navy">{p.name}</span>
          {p.price && <span className="block text-sm text-muted">{p.price}</span>}
          <span className="mt-3 block rounded-full bg-navy px-4 py-2 text-center text-sm font-semibold text-white">{p.buttonLabel ?? "Check price"}</span>
        </a>
      );
    }
  }
}
