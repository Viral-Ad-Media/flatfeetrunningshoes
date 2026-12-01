import { Breadcrumbs } from "@/components/breadcrumbs";
import type { PageRow } from "@/db/schema";
import { expandBlocks } from "@/lib/blocks";
import { renderMarkdown, withHeadingIds } from "@/lib/markdown";

/** A static page created under Pages in the admin (About, Contact, Disclosure...). */
export function PageView({ page }: { page: PageRow }) {
  const html = expandBlocks(withHeadingIds(renderMarkdown(page.body)));
  return (
    <article>
      <header className="bg-sand">
        <div className="mx-auto max-w-3xl px-4 pb-10 pt-8">
          <Breadcrumbs items={[]} />
          <h1 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight text-navy md:text-4xl">{page.title}</h1>
          {page.description && <p className="mt-4 text-lg leading-relaxed text-muted">{page.description}</p>}
        </div>
      </header>
      <div
        className="prose prose-lg mx-auto mt-10 max-w-3xl px-4 prose-headings:font-bold prose-headings:text-navy prose-a:text-coral"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </article>
  );
}
