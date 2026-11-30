import Link from "next/link";
import { getCategories } from "@/lib/content";
import { getMenu } from "@/lib/settings";
import { site } from "@/lib/site";
import { WidgetArea } from "./widget-area";
import { Logo } from "./logo";

const groups = [
  { title: "Shoes", parent: "men/mens-shoes" },
  { title: "Injuries", parent: "men/injury" },
  { title: "Insoles", parent: "insoles-for-flat-feet" },
];

export async function SiteFooter() {
  const [categories, footerMenu] = await Promise.all([getCategories(), getMenu("footer")]);
  return (
    <footer className="mt-20 bg-navy-dark text-white/80">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 md:grid-cols-4">
        <div>
          <div className="rounded-lg bg-white px-3 py-2 inline-block">
            <Logo />
          </div>
          <p className="mt-4 text-sm leading-relaxed">{site.description}</p>
        </div>
        {groups.map((g) => (
          <div key={g.title}>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-white">{g.title}</h2>
            <ul className="mt-4 space-y-2 text-sm">
              <li>
                <Link href={`/${g.parent}/`} className="hover:text-white">
                  All {g.title.toLowerCase()}
                </Link>
              </li>
              {categories
                .filter((c) => c.parent === g.parent)
                .map((c) => (
                  <li key={c.path}>
                    <Link href={`/${c.path}/`} className="hover:text-white">
                      {c.title}
                    </Link>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </div>
      <WidgetArea area="footer" dark className="mx-auto grid max-w-6xl gap-10 px-4 pb-6 md:grid-cols-3" />
      <div className="border-t border-white/10">
        <div className="mx-auto max-w-6xl px-4 py-6 text-xs leading-relaxed text-white/60">
          <p>
            The information on this site is for general education only and isn&apos;t medical advice. If you have
            ongoing foot, leg or joint pain, please see a doctor, podiatrist or physiotherapist.
          </p>
          {footerMenu.length > 0 && (
            <nav aria-label="Footer" className="mt-3">
              <ul className="flex flex-wrap gap-x-5 gap-y-1">
                {footerMenu.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="hover:text-white">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          <p className="mt-2">© {new Date().getFullYear()} {site.name}</p>
        </div>
      </div>
    </footer>
  );
}
