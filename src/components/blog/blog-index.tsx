import Image from "next/image";
import Link from "next/link";
import { PostCard } from "@/components/post-card";
import { getCategoryMaps, readingTime, type Post } from "@/lib/content";
import { formatDate } from "@/lib/format";
import type { Category } from "@/lib/site";

/** Cornerstone guides for the "Start here" path, in reading order. Missing slugs are skipped. */
const startHere = [
  { slug: "flat-feet-vs-overpronation-differences", step: "Know your feet", text: "Flat arch, overpronation, or both? Start with the difference." },
  { slug: "running-shoes-for-flat-feet-in-2026-guide", step: "Pick your shoe", text: "What stability, fit and cushioning should look like for you." },
  { slug: "orthotic-insoles-for-flat-feet-2026", step: "Add support", text: "When an insole helps, and how to choose one that fits." },
];

/** Topic shelves shown on the blog index, each a category hub. */
const shelves = [
  { path: "men/mens-shoes", label: "Shoes", blurb: "Running, trail and gym shoes that keep flat feet stable." },
  { path: "insoles-for-flat-feet", label: "Insoles", blurb: "Arch support you can move between pairs." },
  { path: "men/injury", label: "Injuries", blurb: "Shin splints, heel pain, bunions and how to bounce back." },
];

const topLevel = ["men/mens-shoes", "insoles-for-flat-feet", "men/injury", "foot-health"];

function postsIn(all: Post[], path: string, list: Category[]) {
  const keys = new Set(list.filter((c) => c.path === path || c.path.startsWith(path + "/")).map((c) => c.key));
  return all.filter((p) => p.categories.some((c) => keys.has(c)));
}

export async function BlogIndex({ posts }: { posts: Post[] }) {
  const { list: categories, byKey: categoryByKey } = await getCategoryMaps();
  const [lead, ...rest] = posts;
  const alsoNew = rest.slice(0, 4);
  const bySlug = new Map(posts.map((p) => [p.slug, p]));
  const path = startHere.flatMap((s) => {
    const p = bySlug.get(s.slug);
    return p ? [{ ...s, post: p }] : [];
  });
  const topics = topLevel
    .flatMap((p) => categories.filter((c) => c.path === p))
    .map((c) => ({ c, n: postsIn(posts, c.path, categories).length }));
  const latestUpdate = posts.reduce((m, p) => (p.updatedAt > m ? p.updatedAt : m), "");

  return (
    <>
      {/* Masthead */}
      <header className="relative overflow-hidden bg-navy-dark text-white">
        <div
          aria-hidden
          className="absolute inset-0 opacity-[0.07]"
          style={{ backgroundImage: "radial-gradient(circle at 1px 1px, white 1.5px, transparent 0)", backgroundSize: "28px 28px" }}
        />
        <div aria-hidden className="absolute -left-32 bottom-0 h-80 w-80 rounded-full bg-coral/30 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-4 pb-14 pt-12 md:pb-16 md:pt-16">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-white/80">
            <span className="h-1.5 w-1.5 rounded-full bg-coral" />
            The FlatFeet Journal
          </p>
          <h1 className="mt-5 max-w-3xl text-balance text-4xl font-extrabold leading-[1.05] tracking-tight md:text-6xl">
            Run further on <span className="text-coral">flat feet</span>.
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/70">
            Shoe guides, insole deep-dives and injury know-how, written for runners whose arches don&apos;t do them any
            favours.
          </p>
          <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-4 text-sm">
            <div>
              <dt className="text-white/50">Guides</dt>
              <dd className="text-2xl font-bold">{posts.length}</dd>
            </div>
            <div>
              <dt className="text-white/50">Topics</dt>
              <dd className="text-2xl font-bold">{topics.length}</dd>
            </div>
            {latestUpdate && (
              <div>
                <dt className="text-white/50">Last updated</dt>
                <dd className="text-2xl font-bold">{formatDate(latestUpdate, "short")}</dd>
              </div>
            )}
          </dl>
          <nav aria-label="Topics" className="mt-10">
            <ul className="flex flex-wrap gap-2">
              {topics.map(({ c, n }) => (
                <li key={c.path}>
                  <Link
                    href={`/${c.path}/`}
                    className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium transition hover:border-coral hover:bg-coral"
                  >
                    {c.title}
                    <span className="rounded-full bg-white/15 px-2 text-xs tabular-nums">{n}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      {/* Featured + also new */}
      {lead && (
        <section className="relative z-10 mx-auto -mt-2 max-w-7xl px-4 pt-12">
          <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
            <Link
              href={`/${lead.slug}/`}
              className="group flex flex-col overflow-hidden rounded-[2rem] bg-navy shadow-xl"
            >
              <div className="relative aspect-[16/9] overflow-hidden bg-sky">
                <Image
                  src={lead.image}
                  alt={lead.imageAlt}
                  fill
                  priority
                  sizes="(min-width: 1024px) 760px, 100vw"
                  className="object-cover transition duration-700 group-hover:scale-[1.03]"
                />
                <span className="absolute left-5 top-5 rounded-full bg-coral px-3 py-1 text-xs font-bold uppercase tracking-[0.2em] text-white shadow">
                  Featured
                </span>
              </div>
              <div className="relative flex-1 p-7 md:p-9">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-coral">
                  {categoryByKey.get(lead.categories[0])?.title}
                </p>
                <h2 className="mt-3 max-w-2xl text-balance text-2xl font-extrabold leading-tight text-white md:text-3xl">
                  {lead.title}
                </h2>
                <p className="mt-3 line-clamp-2 max-w-xl text-white/70">{lead.description}</p>
                <p className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-white">
                  Read the guide <span aria-hidden className="text-coral transition group-hover:translate-x-1">→</span>
                  <span className="ml-3 font-normal text-white/60">{readingTime(lead.body)} min</span>
                </p>
              </div>
            </Link>

            <div className="rounded-[2rem] border border-line bg-white p-6 md:p-7">
              <h2 className="flex items-center justify-between text-sm font-bold uppercase tracking-[0.18em] text-navy">
                Also new
                <span aria-hidden className="h-px flex-1 translate-y-px bg-line ml-4" />
              </h2>
              <ol className="mt-5 divide-y divide-line">
                {alsoNew.map((p, i) => (
                  <li key={p.slug}>
                    <Link href={`/${p.slug}/`} className="group flex items-center gap-4 py-4">
                      <span className="w-6 shrink-0 text-2xl font-extrabold tabular-nums text-coral/80">{i + 1}</span>
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 font-semibold leading-snug text-ink group-hover:text-navy">{p.title}</span>
                        <span className="mt-1 block text-xs text-muted">
                          {formatDate(p.updatedAt, "short")} · {readingTime(p.body)} min
                        </span>
                      </span>
                      <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-sky">
                        <Image src={p.image} alt="" fill sizes="64px" className="object-cover" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>
      )}

      {/* Start here */}
      {path.length > 0 && (
        <section className="mx-auto mt-20 max-w-7xl px-4">
          <div className="rounded-[2rem] bg-sand p-6 md:p-10">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-coral">New to flat feet?</p>
                <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-navy">Start here in three reads</h2>
              </div>
              <p className="max-w-sm text-sm text-muted">The short path from &ldquo;why do my shins hurt?&rdquo; to a setup that works.</p>
            </div>
            <ol className="mt-8 grid gap-5 md:grid-cols-3">
              {path.map((s, i) => (
                <li key={s.slug} className="relative">
                  {i < path.length - 1 && (
                    <span aria-hidden className="absolute -right-5 top-10 hidden h-0.5 w-5 bg-coral/40 md:block" />
                  )}
                  <Link
                    href={`/${s.slug}/`}
                    className="group flex h-full flex-col rounded-3xl border border-navy/10 bg-white p-6 transition hover:-translate-y-1 hover:border-coral hover:shadow-lg"
                  >
                    <span className="flex items-center gap-3">
                      <span className="grid h-11 w-11 place-items-center rounded-2xl bg-navy text-lg font-extrabold text-white transition group-hover:bg-coral">
                        {i + 1}
                      </span>
                      <span className="text-xs font-bold uppercase tracking-[0.18em] text-coral">{s.step}</span>
                    </span>
                    <span className="mt-5 text-lg font-bold leading-snug text-ink group-hover:text-navy">{s.post.title}</span>
                    <span className="mt-2 text-sm leading-relaxed text-muted">{s.text}</span>
                    <span className="mt-auto pt-5 text-sm font-semibold text-navy">
                      {readingTime(s.post.body)} min read <span aria-hidden className="text-coral">→</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* Topic shelves */}
      {shelves.map((s, idx) => {
        const items = postsIn(posts, s.path, categories).slice(0, 3);
        if (!items.length) return null;
        const total = postsIn(posts, s.path, categories).length;
        return (
          <section key={s.path} className="mx-auto mt-20 max-w-7xl px-4">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
              <div className="flex items-end gap-5">
                <span className="text-5xl font-extrabold leading-none text-line md:text-6xl" aria-hidden>
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <div>
                  <h2 className="text-2xl font-extrabold tracking-tight text-navy md:text-3xl">{s.label}</h2>
                  <p className="mt-1 text-sm text-muted">{s.blurb}</p>
                </div>
              </div>
              <Link
                href={`/${s.path}/`}
                className="rounded-full border border-navy/15 px-4 py-2 text-sm font-semibold text-navy transition hover:border-navy hover:bg-navy hover:text-white"
              >
                All {total} {s.label.toLowerCase()} articles
              </Link>
            </div>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((p) => (
                <PostCard key={p.slug} post={p} />
              ))}
            </div>
          </section>
        );
      })}

      {/* Full index */}
      <section className="mx-auto mt-24 max-w-7xl px-4">
        <div className="overflow-hidden rounded-[2rem] border border-line">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line px-6 py-6 md:px-10">
            <h2 className="text-2xl font-extrabold tracking-tight text-navy">Every article</h2>
            <p className="text-sm text-muted">{posts.length} guides, newest first</p>
          </div>
          <ul className="-mb-px grid md:grid-cols-2">
            {posts.map((p) => {
              const cat = categoryByKey.get(p.categories[0]);
              return (
                <li key={p.slug} className="border-b border-line md:odd:border-r">
                  <Link href={`/${p.slug}/`} className="group flex items-baseline gap-4 px-6 py-4 transition hover:bg-sky/50 md:px-10">
                    <span className="w-24 shrink-0 text-xs tabular-nums text-muted">{formatDate(p.updatedAt, "short")}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold leading-snug text-ink group-hover:text-coral">{p.title}</span>
                      {cat && <span className="mt-0.5 block text-xs font-medium uppercase tracking-wider text-muted">{cat.title}</span>}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </>
  );
}
