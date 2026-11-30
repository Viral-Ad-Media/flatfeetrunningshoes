import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogIndex } from "@/components/blog/blog-index";
import { CategoryView } from "@/components/blog/category-view";
import { PostView } from "@/components/blog/post-view";
import { getAllPosts, getPost, getPostsForCategory } from "@/lib/content";
import { categories, categoryByPath } from "@/lib/site";

export const revalidate = 300;
export const dynamicParams = true;

type Params = { path: string[] };

export async function generateStaticParams(): Promise<Params[]> {
  const posts = await getAllPosts();
  return [...posts.map((p) => ({ path: [p.slug] })), ...categories.map((c) => ({ path: c.path.split("/") }))];
}

async function resolve(path: string[]) {
  const joined = path.join("/");
  const category = categoryByPath.get(joined);
  if (category) return { kind: "category" as const, category };
  if (path.length === 1) {
    const post = await getPost(path[0]);
    if (post) return { kind: "post" as const, post };
  }
  return null;
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const r = await resolve((await params).path);
  if (!r) return {};
  if (r.kind === "category") {
    return {
      title: r.category.title,
      description: r.category.intro,
      alternates: { canonical: `/${r.category.path}/` },
    };
  }
  const p = r.post;
  return {
    title: p.title,
    description: p.description,
    alternates: { canonical: `/${p.slug}/` },
    openGraph: {
      type: "article",
      title: p.title,
      description: p.description,
      images: [{ url: p.image }],
      publishedTime: p.publishedAt,
      modifiedTime: p.updatedAt,
    },
  };
}

export default async function Page({ params }: { params: Promise<Params> }) {
  const r = await resolve((await params).path);
  if (!r) notFound();
  if (r.kind === "post") return <PostView post={r.post} />;
  if (r.category.path === "blog") return <BlogIndex posts={await getAllPosts()} />;
  return <CategoryView category={r.category} posts={await getPostsForCategory(r.category.path)} />;
}
