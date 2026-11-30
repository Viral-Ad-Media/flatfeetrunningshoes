import Image from "next/image";
import Link from "next/link";
import { readingTime, type Post } from "@/lib/content";
import { formatDate } from "@/lib/format";
import { categoryByKey } from "@/lib/site";

export function PostCard({ post, priority = false }: { post: Post; priority?: boolean }) {
  const cat = post.categories.map((k) => categoryByKey.get(k)).find(Boolean);
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-3xl border border-line bg-white transition duration-300 hover:-translate-y-1 hover:border-navy/20 hover:shadow-[0_18px_40px_-18px_rgba(18,58,99,0.35)]">
      <div className="relative aspect-[3/2] overflow-hidden bg-sky">
        <Image
          src={post.image}
          alt={post.imageAlt}
          fill
          priority={priority}
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition duration-500 group-hover:scale-[1.04]"
        />
      </div>
      <div className="flex flex-1 flex-col p-5">
        {cat && (
          <p className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-coral">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-coral" />
            {cat.title}
          </p>
        )}
        <h3 className="text-lg font-bold leading-snug text-ink">
          <Link href={`/${post.slug}/`} className="after:absolute after:inset-0 group-hover:text-navy">
            {post.title}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">{post.description}</p>
        <p className="mt-auto flex items-center gap-2 pt-4 text-xs font-medium text-muted">
          <span>{formatDate(post.updatedAt, "short")}</span>
          <span aria-hidden className="h-1 w-1 rounded-full bg-muted/40" />
          <span>{readingTime(post.body)} min read</span>
          <span aria-hidden className="ml-auto text-coral opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100">
            Read →
          </span>
        </p>
      </div>
    </article>
  );
}
