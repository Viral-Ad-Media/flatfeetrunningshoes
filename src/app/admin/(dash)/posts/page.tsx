import type { Metadata } from "next";
import Link from "next/link";
import { ContentList } from "@/components/admin/content-list";
import { requireCap } from "@/lib/admin";
import { loadList, type ListQuery } from "../list-data";

export const metadata: Metadata = { title: "Posts" };

export default async function PostsList({ searchParams }: { searchParams: Promise<ListQuery & { trashed?: string; denied?: string }> }) {
  const me = await requireCap("edit_posts");
  const q = await searchParams;
  const { list, counts, status, categories } = await loadList("post", q, me);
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
      <h1 className="wp-heading-inline">Posts</h1>
      <Link href="/admin/posts/new/" className="page-title-action">
        Add New Post
      </Link>
      <hr className="wp-header-end" />
      {q.trashed && (
        <div className="notice notice-success">
          <p>1 post moved to the Trash.</p>
        </div>
      )}
      {q.denied && (
        <div className="notice notice-error">
          <p>Sorry, you are not allowed to edit that post.</p>
        </div>
      )}
      <ul className="subsubsub">
        {views.map(([k, label]) => (
          <li key={k}>
            <Link href={k === "all" ? "/admin/posts/" : `/admin/posts/?post_status=${k}`} className={status === k ? "current" : ""}>
              {label} <span className="count">({counts[k]})</span>
            </Link>
          </li>
        ))}
      </ul>
      <form className="search-box" method="get">
        {status !== "all" && <input type="hidden" name="post_status" value={status} />}
        <label htmlFor="post-search-input" style={{ position: "absolute", left: -9999 }}>
          Search Posts
        </label>
        <input type="search" id="post-search-input" name="s" defaultValue={q.s} />
        <button className="button">Search Posts</button>
      </form>
      {(q.cat || q.tag) && (
        <p style={{ clear: "both", paddingTop: 8 }}>
          Filtered by {q.cat ? `category “${categories.find((c) => c.key === q.cat)?.title ?? q.cat}”` : `tag “${q.tag}”`}. <Link href="/admin/posts/">Clear filter</Link>
        </p>
      )}
      <ContentList type="post" rows={list} inTrash={status === "trash"} categories={categories} />
    </div>
  );
}
