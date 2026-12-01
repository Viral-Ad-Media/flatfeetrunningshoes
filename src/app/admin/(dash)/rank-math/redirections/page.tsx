import type { Metadata } from "next";
import { desc } from "drizzle-orm";
import { requireDb } from "@/db";
import { redirects } from "@/db/schema";
import { Redirections } from "@/components/admin/redirections";
import { requireCap } from "@/lib/admin";
import { legacyRedirects } from "@/lib/legacy-redirects";

export const metadata: Metadata = { title: "Redirections" };

export default async function RedirectionsPage() {
  await requireCap("manage_options");
  const rows = await requireDb().select().from(redirects).orderBy(desc(redirects.createdAt));
  return (
    <div className="wrap">
      <h1 className="wp-heading-inline">Rank Math SEO › Redirections</h1>
      <hr className="wp-header-end" />
      <Redirections rows={rows.map((r) => ({ id: r.id, source: r.source, destination: r.destination, code: r.code, enabled: r.enabled, hits: r.hits }))} builtIn={legacyRedirects} />
    </div>
  );
}
