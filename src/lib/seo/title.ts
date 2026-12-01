/** Pure helpers shared by the editor (browser) and the server. */
export type TitleVars = { title_separator: string; blogname: string; blogdescription: string };

/** Rank Math style title variables: %title%, %sep%, %sitename%, %tagline%, %currentyear%. */
export function applyTitleTemplate(template: string, title: string, s: TitleVars) {
  return template
    .replace(/%title%/g, title)
    .replace(/%sep%/g, s.title_separator)
    .replace(/%sitename%/g, s.blogname)
    .replace(/%tagline%/g, s.blogdescription)
    .replace(/%currentyear%/g, String(new Date().getFullYear()))
    .replace(/\s+/g, " ")
    .trim();
}

export function resolveSeoTitle(item: { title: string; seoTitle: string }, template: string, s: TitleVars) {
  return item.seoTitle.trim() ? applyTitleTemplate(item.seoTitle, item.title, s) : applyTitleTemplate(template, item.title, s);
}

export function resolveSeoDescription(item: { description: string; seoDescription: string }) {
  return (item.seoDescription.trim() || item.description).trim();
}

/** Questions under a "Frequently asked questions" H2, written as ### headings, for FAQPage schema. */
export function extractFaqs(md: string) {
  const m = md.match(/^##\s+(?:Frequently asked questions|FAQs?)\b.*$([\s\S]*?)(?=^##\s|$(?![\s\S]))/im);
  if (!m) return [];
  return [...m[1].matchAll(/^###\s+(.+)\n+([\s\S]*?)(?=^###\s|$(?![\s\S]))/gm)].map((q) => ({
    question: q[1].trim(),
    answer: q[2].replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[*_`]/g, "").replace(/\s+/g, " ").trim(),
  }));
}
