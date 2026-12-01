import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { PostCard } from "@/components/post-card";
import { db } from "@/db";
import { tagsTable } from "@/db/schema";
import { getPostsForTag, tagSlug } from "@/lib/content";

export const revalidate = 86400;

async function load(slug: string) {
  const list = await getPostsForTag(slug);
  if (!list.length) return null;
  const name = list.flatMap((p) => p.tags).find((t) => tagSlug(t) === slug) ?? slug;
  let description = "";
  if (db) {
    try {
      const [row] = await db.select().from(tagsTable).where(eq(tagsTable.slug, slug)).limit(1);
      description = row?.description ?? "";
    } catch {}
  }
  return { name, description, list };
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const t = await load(slug);
  if (!t) return {};
  return {
    title: `${t.name} Articles`,
    description: t.description || `Articles about ${t.name.toLowerCase()} for people with flat feet.`,
    alternates: { canonical: `/tag/${slug}/` },
    // Thin archive pages: let search engines follow links but not index them, like Rank Math's default.
    robots: { index: false, follow: true },
  };
}

export default async function TagPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const t = await load(slug);
  if (!t) notFound();
  return (
    <>
      <header className="bg-sand">
        <div className="mx-auto max-w-6xl px-4 pb-12 pt-8">
          <Breadcrumbs items={[]} />
          <p className="mt-5 text-sm font-semibold uppercase tracking-wider text-coral">Tag</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-navy md:text-4xl">{t.name}</h1>
          {t.description && <p className="mt-3 max-w-2xl text-lg leading-relaxed text-muted">{t.description}</p>}
        </div>
      </header>
      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {t.list.map((p, i) => (
            <PostCard key={p.slug} post={p} priority={i < 3} />
          ))}
        </div>
      </section>
    </>
  );
}
