import Image from "next/image";
import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { PostCard } from "@/components/post-card";
import { getCategoryMaps, readingTime, type Post } from "@/lib/content";
import type { Category } from "@/lib/site";
import { categoryTrail } from "./post-view";

/** Topic hub page: a compact masthead, the newest post featured wide, then the rest in a grid. */
export async function CategoryView({ category, posts }: { category: Category; posts: Post[] }) {
  const { list, byPath } = await getCategoryMaps();
  const children = list.filter((c) => c.parent === category.path);
  const crumbs = categoryTrail(category, byPath);
  const [lead, ...rest] = posts;

  return (
    <>
      <header className="relative overflow-hidden bg-sand">
        <div aria-hidden className="pointer-events-none absolute -right-20 -top-28 h-80 w-80 rounded-full bg-coral/15 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-4 pb-12 pt-8 md:pb-14">
          <Breadcrumbs items={crumbs.slice(0, -1)} />
          <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-coral">
                {posts.length} {posts.length === 1 ? "guide" : "guides"}
              </p>
              <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-navy md:text-5xl">{category.title}</h1>
              <p className="mt-3 max-w-2xl text-lg leading-relaxed text-muted">{category.intro}</p>
            </div>
          </div>
          {children.length > 0 && (
            <ul className="mt-7 flex flex-wrap gap-2">
              {children.map((c) => (
                <li key={c.path}>
                  <Link
                    href={`/${c.path}/`}
                    className="inline-block rounded-full border border-navy/15 bg-white px-4 py-2 text-sm font-medium text-navy transition hover:border-coral hover:bg-coral hover:text-white"
                  >
                    {c.title}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-4 py-12">
        {lead ? (
          <>
            <Link
              href={`/${lead.slug}/`}
              className="group grid overflow-hidden rounded-[2rem] border border-line bg-white transition hover:shadow-xl md:grid-cols-[1.2fr_1fr]"
            >
              <div className="relative aspect-[3/2] bg-sky md:aspect-auto md:min-h-[20rem]">
                <Image
                  src={lead.image}
                  alt={lead.imageAlt}
                  fill
                  priority
                  sizes="(min-width: 768px) 640px, 100vw"
                  className="object-cover transition duration-500 group-hover:scale-[1.03]"
                />
              </div>
              <div className="flex flex-col justify-center p-7 md:p-10">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-coral">Latest in {category.title}</p>
                <h2 className="mt-3 text-balance text-2xl font-extrabold leading-tight text-navy md:text-3xl">{lead.title}</h2>
                <p className="mt-3 line-clamp-3 text-muted">{lead.description}</p>
                <p className="mt-6 text-sm font-semibold text-navy">
                  Read the guide <span aria-hidden className="text-coral">→</span>
                  <span className="ml-3 font-normal text-muted">{readingTime(lead.body)} min</span>
                </p>
              </div>
            </Link>
            {rest.length > 0 && (
              <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {rest.map((p, i) => (
                  <PostCard key={p.slug} post={p} priority={i < 3} />
                ))}
              </div>
            )}
          </>
        ) : (
          <p className="text-muted">New articles are on the way.</p>
        )}
      </section>
    </>
  );
}
