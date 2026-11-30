import { cache } from "react";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { mainNav, site } from "./site";

export type MenuItem = { label: string; href: string; children?: MenuItem[] };

export type Widget =
  | { id: string; type: "text"; title: string; text: string }
  | { id: string; type: "recent-posts"; title: string; count: number }
  | { id: string; type: "categories"; title: string }
  | { id: string; type: "links"; title: string; links: MenuItem[] }
  | { id: string; type: "product"; title: string; productId: string };

export type WidgetArea = "article-sidebar" | "footer";

export const WIDGET_AREAS: { id: WidgetArea; name: string; description: string }[] = [
  { id: "article-sidebar", name: "Article Sidebar", description: "Shown beside every article on wide screens." },
  { id: "footer", name: "Footer", description: "Shown above the copyright line in the site footer." },
];

export const DEFAULT_SETTINGS = {
  blogname: site.name,
  blogdescription: site.description,
  siteurl: site.url,
  admin_email: "",
  timezone: "America/New_York",
  date_format: "F j, Y",
  posts_per_page: "10",
  /** "0" asks search engines not to index the site, like WordPress' Reading setting. */
  blog_public: "1",
  title_separator: "|",
  post_title_template: "%title% %sep% %sitename%",
  default_schema: "Article",
  menu_primary: JSON.stringify(mainNav),
  menu_footer: "[]",
  widgets: JSON.stringify({ "article-sidebar": [], footer: [] }),
};

export type SettingKey = keyof typeof DEFAULT_SETTINGS;
export type Settings = Record<SettingKey, string>;

export const getSettings = cache(async (): Promise<Settings> => {
  const out: Settings = { ...DEFAULT_SETTINGS };
  if (!db) return out;
  try {
    for (const r of await db.select().from(settings)) {
      if (r.key in out) out[r.key as SettingKey] = r.value;
    }
  } catch {
    // Table missing before the migration runs: use defaults.
  }
  return out;
});

export function parseJson<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function getMenu(location: "primary" | "footer"): Promise<MenuItem[]> {
  const s = await getSettings();
  return parseJson<MenuItem[]>(location === "primary" ? s.menu_primary : s.menu_footer, []);
}

export async function getWidgets(area: WidgetArea): Promise<Widget[]> {
  const s = await getSettings();
  return parseJson<Record<string, Widget[]>>(s.widgets, {})[area] ?? [];
}

export { applyTitleTemplate } from "./seo/title";
