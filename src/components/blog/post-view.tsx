import Image from "next/image";
import Link from "next/link";
import { AffiliateProductBox } from "@/components/affiliate-product";
import { ReadingProgress } from "@/components/article/reading-progress";
import { TocInline, TocRail } from "@/components/article/toc";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Logo } from "@/components/logo";
import { PostCard } from "@/components/post-card";
import { getProductsByIds, normalizeProduct, type AffiliateProduct } from "@/lib/affiliate";
import { getRelated, readingTime, type Post } from "@/lib/content";
import { formatDate } from "@/lib/format";
import { headings, splitBody, withSummaryBox } from "@/lib/markdown";
import { categoryByKey, categoryByPath, site, type Category } from "@/lib/site";

export function categoryTrail(cat: Category | undefined): { href: string; label: string }[] {
  const out: { href: string; label: string }[] = [];
  let c = cat;
  while (c) {
    out.unshift({ href: `/${c.path}/`, label: c.title });
    c = c.parent ? categoryByPath.get(c.parent) : undefined;
  }
  return out;
}

type Block = { kind: "html"; html: string } | { kind: "product"; product: AffiliateProduct };

async function buildBlocks(body: string): Promise<Block[]> {
  const segments = splitBody(body);
  const ids = segments.flatMap((s) => (s.kind === "product-ref" ? [s.id] : []));
  const saved = new Map((ids.length ? await getProductsByIds(ids) : []).map((p) => [p.id, p]));
  const blocks: Block[] = [];
  segments.forEach((s, i) => {
    if (s.kind === "html") blocks.push({ kind: "html", html: withSummaryBox(s.html) });
    else if (s.kind === "product-ref") {
      const p = saved.get(s.id);
      if (p) blocks.push({ kind: "product", product: p });
    } else {
      try {
        const p = normalizeProduct(JSON.parse(s.json), `inline-${i}`);
        if (p) blocks.push({ kind: "product", product: p });
      } catch {
        /* malformed inline product: skip it rather than break the article */
      }
    }
  });
  return blocks;
}

const proseClasses =
  "prose prose-lg max-w-none prose-headings:scroll-mt-28 prose-headings:text-navy prose-h2:mt-14 prose-h2:text-[1.7rem] prose-h2:font-extrabold prose-h2:tracking-tight prose-h3:font-bold prose-p:text-ink/85 prose-li:text-ink/85 prose-a:font-medium prose-a:text-coral prose-a:underline-offset-4 hover:prose-a:underline prose-a:no-underline prose-strong:text-ink prose-li:marker:text-coral";

export async function PostView({ post }: { post: Post }) {
  const primary = post.categories.map((k) => categoryByKey.get(k)).find(Boolean);
  const allCats = post.categories.map((k) => categoryByKey.get(k)).filter((c): c is Category => Boolean(c));
  const showToc = (post as Post & { showToc?: boolean }).showToc !== false;
  const toc = showToc ? headings(post.body) : [];
  const hasToc = toc.length > 2;
  const blocks = await buildBlocks(post.body);
  const products = blocks.flatMap((b) => (b.kind === "product" ? [b.product] : []));
  const related = await getRelated(post);
  const minutes = readingTime(post.body);
  const updated = post.updatedAt && post.updatedAt.slice(0, 10) !== post.publishedAt.slice(0, 10);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.description,
    image: new URL(post.image, site.url).toString(),
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    mainEntityOfPage: new URL(`/${post.slug}/`, site.url).toString(),
    publisher: { "@type": "Organization", name: site.name },
  };

  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <ReadingProgress targetId="article-body" />

      {/* Hero */}
      <header className="relative overflow-hidden bg-sand">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-coral/10 blur-3xl"
        />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 pb-14 pt-8 lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:pb-20 lg:pt-12">
          <div>
            <Breadcrumbs items={categoryTrail(primary)} />
            {primary && (
              <Link
                href={`/${primary.path}/`}
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-coral px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-coral/90"
              >
                <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-white" />
                {primary.title}
              </Link>
            )}
            <h1 className="mt-4 text-balance text-3xl font-extrabold leading-[1.1] tracking-tight text-navy md:text-[2.75rem]">
              {post.title}
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">{post.description}</p>
            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-navy/10 pt-5 text-sm text-muted">
              <span className="flex items-center gap-2.5">
                <span className="rounded-full bg-white p-1 shadow-sm">
                  <Logo className="[&>span:last-child]:hidden" />
                </span>
                <span className="font-semibold text-ink">{site.name} team</span>
              </span>
              <span className="flex items-center gap-1.5">
                <CalendarIcon />
                {updated ? `Updated ${formatDate(post.updatedAt)}` : formatDate(post.publishedAt)}
              </span>
              <span className="flex items-center gap-1.5">
                <ClockIcon />
                {minutes} min read
              </span>
            </div>
          </div>
          <div className="relative">
            <div aria-hidden className="absolute -bottom-4 -right-4 left-6 top-6 rounded-[2rem] bg-navy" />
            <div aria-hidden className="absolute -left-3 -top-3 h-20 w-20 rounded-2xl bg-coral" />
            <div className="relative aspect-[3/2] overflow-hidden rounded-[2rem] shadow-xl ring-4 ring-white">
              <Image src={post.image} alt={post.imageAlt} fill priority sizes="(min-width: 1024px) 560px, 100vw" className="object-cover" />
            </div>
          </div>
        </div>
      </header>

      {/* Body */}
      <div
        className={`mx-auto mt-12 grid max-w-7xl gap-12 px-4 lg:mt-16 ${
          hasToc ? "lg:grid-cols-[13rem_minmax(0,1fr)] xl:grid-cols-[13rem_minmax(0,44rem)_15rem]" : "lg:grid-cols-[minmax(0,44rem)_15rem] lg:justify-center"
        }`}
      >
        {hasToc && (
          <aside className="hidden lg:block">
            <TocRail items={toc} />
          </aside>
        )}

        <div id="article-body" className="article-body min-w-0">
          {hasToc && <TocInline items={toc} />}
          {products.length > 0 && (
            <p className="mb-8 rounded-xl bg-sky/60 px-4 py-3 text-xs leading-relaxed text-muted">
              <strong className="text-navy">Heads up:</strong> some links in this article are affiliate links. If you buy
              through them we may earn a small commission, at no extra cost to you.
            </p>
          )}
          {blocks.map((b, i) =>
            b.kind === "html" ? (
              <div key={i} className={proseClasses} dangerouslySetInnerHTML={{ __html: b.html }} />
            ) : (
              <AffiliateProductBox key={i} product={b.product} />
            ),
          )}

          <aside className="mt-14 flex gap-4 rounded-2xl border border-line bg-white p-5 text-sm leading-relaxed text-muted">
            <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sand font-serif text-lg font-bold italic text-navy">i</span>
            <p>
              This article is general information, not medical advice. If you have pain that lasts more than a couple of
              weeks or keeps you from running, see a doctor, podiatrist or physiotherapist.
            </p>
          </aside>

          {allCats.length > 0 && (
            <div className="mt-8 flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-navy">Filed under</span>
              {allCats.map((c) => (
                <Link
                  key={c.path}
                  href={`/${c.path}/`}
                  className="rounded-full border border-line px-3 py-1 text-sm text-ink/80 transition hover:border-navy hover:text-navy"
                >
                  {c.title}
                </Link>
              ))}
            </div>
          )}
        </div>

        <aside className={`hidden ${hasToc ? "xl:block" : "lg:block"}`}>
          <div className="sticky top-24 space-y-6">
            {products.length > 0 && (
              <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-coral">Our picks</p>
                <ol className="mt-4 space-y-3">
                  {products.map((p, i) => (
                    <li key={p.id + i}>
                      <a href={`#product-${p.id}`} className="group flex items-center gap-3">
                        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-navy text-xs font-bold text-white">
                          {i + 1}
                        </span>
                        <span className="text-sm font-medium leading-snug text-ink group-hover:text-coral">{p.name}</span>
                      </a>
                    </li>
                  ))}
                </ol>
              </div>
            )}
            {related.length > 0 && (
              <div className="rounded-2xl bg-navy p-5 text-white">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/60">Read next</p>
                <ul className="mt-4 space-y-4">
                  {related.map((p) => (
                    <li key={p.slug}>
                      <Link href={`/${p.slug}/`} className="group block">
                        <span className="text-sm font-semibold leading-snug group-hover:underline">{p.title}</span>
                        <span className="mt-1 block text-xs text-white/60">{readingTime(p.body)} min read</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="mt-24 bg-sky/60">
          <div className="mx-auto max-w-7xl px-4 py-16">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-coral">Keep going</p>
                <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-navy">More for flat-footed runners</h2>
              </div>
              <Link href="/blog/" className="text-sm font-semibold text-navy hover:text-coral">
                Browse all articles →
              </Link>
            </div>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((p) => (
                <PostCard key={p.slug} post={p} />
              ))}
            </div>
          </div>
        </section>
      )}
    </article>
  );
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden className="h-4 w-4 text-coral" fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3" y="4.5" width="14" height="12" rx="2" />
      <path d="M3 8.5h14M7 2.5v4M13 2.5v4" strokeLinecap="round" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden className="h-4 w-4 text-coral" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="10" cy="10" r="7.5" />
      <path d="M10 6v4l2.5 2" strokeLinecap="round" />
    </svg>
  );
}
