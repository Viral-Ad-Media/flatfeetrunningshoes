import type { Metadata } from "next";
import Link from "next/link";
import { ContentList } from "@/components/admin/content-list";
import { requireCap } from "@/lib/admin";
import { loadList, type ListQuery } from "../list-data";

export const metadata: Metadata = { title: "Pages" };

export default async function PagesList({ searchParams }: { searchParams: Promise<ListQuery & { trashed?: string; denied?: string }> }) {
  const me = await requireCap("edit_pages");
  const q = await searchParams;
  const { list, counts, status, categories } = await loadList("page", q, me);
  const views = [
    ["all", "All"],
    ["mine", "Mine"],
    ["published", "Published"],
    ["draft", "Drafts"],
    ["pending", "Pending"],
    ["trash", "Trash"],
  ].filter(([k]) => k === "all" || counts[k] > 0);
  return (
    <div className="wrap">
      <h1 className="wp-heading-inline">Pages</h1>
      <Link href="/admin/pages/new/" className="page-title-action">
        Add New Page
      </Link>
      <hr className="wp-header-end" />
      {q.trashed && (
        <div className="notice notice-success">
          <p>1 page moved to the Trash.</p>
        </div>
      )}
      {q.denied && (
        <div className="notice notice-error">
          <p>Sorry, you are not allowed to edit that page.</p>
        </div>
      )}
      <ul className="subsubsub">
        {views.map(([k, label]) => (
          <li key={k}>
            <Link href={k === "all" ? "/admin/pages/" : `/admin/pages/?post_status=${k}`} className={status === k ? "current" : ""}>
              {label} <span className="count">({counts[k]})</span>
            </Link>
          </li>
        ))}
      </ul>
      <form className="search-box" method="get">
        {status !== "all" && <input type="hidden" name="post_status" value={status} />}
        <label htmlFor="post-search-input" style={{ position: "absolute", left: -9999 }}>
          Search Pages
        </label>
        <input type="search" id="post-search-input" name="s" defaultValue={q.s} />
        <button className="button">Search Pages</button>
      </form>
      
      <ContentList type="page" rows={list} inTrash={status === "trash"} categories={categories} />
    </div>
  );
}
