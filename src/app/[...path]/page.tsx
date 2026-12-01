import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogIndex } from "@/components/blog/blog-index";
import { CategoryView } from "@/components/blog/category-view";
import { PostView } from "@/components/blog/post-view";
import { JsonLd } from "@/components/json-ld";
import { PageView } from "@/components/page-view";
import { getAllPosts, getCategoryMaps, getPage, getPost, getPostsForCategory } from "@/lib/content";
import { followRedirect } from "@/lib/redirects";
import { articleSchema, itemMetadata } from "@/lib/seo/meta";
import { categories } from "@/lib/site";

export const revalidate = 86400;
export const dynamicParams = true;

type Params = { path: string[] };

export async function generateStaticParams(): Promise<Params[]> {
  const posts = await getAllPosts();
  return [...posts.map((p) => ({ path: [p.slug] })), ...categories.map((c) => ({ path: c.path.split("/") }))];
}

async function resolve(path: string[]) {
  const joined = path.join("/");
  const category = (await getCategoryMaps()).byPath.get(joined);
  if (category) return { kind: "category" as const, category };
  if (path.length === 1) {
    const post = await getPost(path[0]);
    if (post) return { kind: "post" as const, post };
    const page = await getPage(path[0]);
    if (page) return { kind: "page" as const, page };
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
  if (r.kind === "page") return itemMetadata(r.page, "website");
  return itemMetadata(r.post);
}

export default async function Page({ params }: { params: Promise<Params> }) {
  const r = await resolve((await params).path);
  if (!r) {
    await followRedirect((await params).path);
    notFound();
  }
  if (r.kind === "page") return <PageView page={r.page} />;
  if (r.kind === "post") {
    const { byKey, byPath } = await getCategoryMaps();
    const crumbs: { href: string; label: string }[] = [];
    for (let c = r.post.categories.map((k) => byKey.get(k)).find(Boolean); c; c = c.parent ? byPath.get(c.parent) : undefined)
      crumbs.unshift({ href: `/${c.path}/`, label: c.title });
    return (
      <>
        <JsonLd data={articleSchema(r.post, crumbs)} />
        <PostView post={r.post} />
      </>
    );
  }
  if (r.category.path === "blog") return <BlogIndex posts={await getAllPosts()} />;
  return <CategoryView category={r.category} posts={await getPostsForCategory(r.category.path)} />;
}
