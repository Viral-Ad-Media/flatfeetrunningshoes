import type { Metadata } from "next";
import { getSettings } from "@/lib/settings";
import { site } from "@/lib/site";
import { extractFaqs, resolveSeoDescription, resolveSeoTitle } from "./title";

type SeoItem = {
  slug: string;
  title: string;
  description: string;
  body: string;
  seoTitle: string;
  seoDescription: string;
  canonicalUrl: string;
  robots: string;
  ogTitle: string;
  ogDescription: string;
  image?: string;
  imageAlt?: string;
  publishedAt?: string | Date;
  updatedAt?: string | Date;
};

/** The site-wide share card from src/app/opengraph-image.png (regenerate with scripts/brand/generate.cjs). */
export const defaultShareImage = {
  url: "/opengraph-image.png",
  width: 1200,
  height: 630,
  alt: `${site.name}: running shoes, insoles and foot care for flat feet`,
};

const iso = (d?: string | Date) => (d instanceof Date ? d.toISOString() : d);

function robotsFrom(value: string, sitePublic: boolean): Metadata["robots"] {
  const v = value.toLowerCase();
  return { index: sitePublic && !v.includes("noindex"), follow: !v.includes("nofollow") };
}

/** Page <head> for a post or page, built from its Rank Math fields. */
export async function itemMetadata(item: SeoItem, kind: "article" | "website" = "article"): Promise<Metadata> {
  const s = await getSettings();
  const title = resolveSeoTitle(item, s.post_title_template, s);
  const description = resolveSeoDescription(item);
  const canonical = item.canonicalUrl.trim() || `/${item.slug}/`;
  // A page's own openGraph replaces the layout's, so restate the site fields and pick an image:
  // the featured image when there is one, otherwise the default share card.
  const image = item.image ? { url: item.image, alt: item.imageAlt || item.title } : defaultShareImage;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical },
    robots: robotsFrom(item.robots, s.blog_public !== "0"),
    openGraph: {
      type: kind,
      title: item.ogTitle.trim() || title,
      description: item.ogDescription.trim() || description,
      url: canonical,
      siteName: site.name,
      locale: "en_US",
      images: [image],
      ...(kind === "article" ? { publishedTime: iso(item.publishedAt), modifiedTime: iso(item.updatedAt) } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: item.ogTitle.trim() || title,
      description: item.ogDescription.trim() || description,
      images: [image],
    },
  };
}

/** Extra JSON-LD for an article: FAQPage from its FAQ section and a BreadcrumbList. */
export function articleSchema(item: { slug: string; title: string; body: string; schemaType?: string }, trail: { href: string; label: string }[]) {
  const out: object[] = [];
  if (item.schemaType === "None") return out;
  const abs = (p: string) => new URL(p, site.url).toString();
  out.push({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [{ href: "/", label: "Home" }, ...trail, { href: `/${item.slug}/`, label: item.title }].map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.label,
      item: abs(c.href),
    })),
  });
  const faqs = extractFaqs(item.body);
  if (faqs.length) {
    out.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
    });
  }
  return out;
}
