import type { Metadata } from "next";
import { requireCap } from "@/lib/admin";

export const metadata: Metadata = { title: "Export" };

const CHOICES: [string, string][] = [
  ["all", "All content"],
  ["posts", "Posts"],
  ["pages", "Pages"],
  ["categories", "Categories"],
  ["tags", "Tags"],
  ["products", "Affiliate Products"],
  ["redirects", "Redirections"],
  ["settings", "Settings, menus and widgets"],
  ["media", "Media (details only, not the files)"],
];

export default async function ExportPage() {
  await requireCap("manage_options");
  return (
    <div className="wrap">
      <h1>Export</h1>
      <p>When you click the button below the site will create a JSON file for you to save to your computer.</p>
      <p>This file holds your posts, pages, categories, tags, affiliate products, redirections and settings. Use Tools › Import on this or another copy of the site to bring it back.</p>
      <h2>Choose what to export</h2>
      <form method="get" action="/admin/tools/export/download/">
        <fieldset>
          {CHOICES.map(([v, label], i) => (
            <p key={v}>
              <label>
                <input type="radio" name="content" value={v} defaultChecked={i === 0} /> {label}
              </label>
            </p>
          ))}
        </fieldset>
        <p className="submit">
          <button type="submit" className="button button-primary">Download Export File</button>
        </p>
      </form>
    </div>
  );
}
