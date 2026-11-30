import { expandBlocks } from "../blocks";
import { renderMarkdown } from "../markdown";
import { analyzeSeo, parseKeywords, type SeoResult } from "./analyzer";
import { resolveSeoDescription, resolveSeoTitle, type TitleVars } from "./title";

export type ScorableItem = {
  title: string;
  slug: string;
  description: string;
  body: string;
  imageAlt?: string;
  focusKeyword: string;
  seoTitle: string;
  seoDescription: string;
};

/** Runs the Rank Math style analysis on a post or page as it would be published. */
export function scoreItem(
  item: ScorableItem,
  opts: { template: string; vars: TitleVars; siteUrl: string; usedKeywords: string[] },
): SeoResult {
  let host = "flatfeetrunningshoes.com";
  try {
    host = new URL(opts.siteUrl).hostname;
  } catch {}
  return analyzeSeo({
    keywords: parseKeywords(item.focusKeyword),
    seoTitle: resolveSeoTitle(item, opts.template, opts.vars),
    seoDescription: resolveSeoDescription(item),
    slug: item.slug,
    html: expandBlocks(renderMarkdown(item.body)),
    featuredImageAlt: item.imageAlt,
    siteHost: host,
    usedKeywords: opts.usedKeywords,
  });
}
