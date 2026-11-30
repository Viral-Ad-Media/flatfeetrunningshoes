import type { Metadata } from "next";
import Link from "next/link";
import { requireCap } from "@/lib/admin";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Permalink Settings" };

export default async function Permalinks() {
  await requireCap("manage_options");
  const s = await getSettings();
  const base = s.siteurl.replace(/\/$/, "");
  return (
    <div className="wrap">
      <h1>Permalink Settings</h1>
      <p>This site uses the <b>Post name</b> structure, which keeps the URLs the old WordPress site ranked with.</p>
      <table className="form-table" role="presentation">
        <tbody>
          <tr>
            <th><label><input type="radio" checked readOnly /> Post name</label></th>
            <td><code>{base}/sample-post/</code></td>
          </tr>
          <tr>
            <th>Category base</th>
            <td><code>{base}/men/mens-shoes/running/</code> (category paths, no /category/ prefix)</td>
          </tr>
          <tr>
            <th>Tag base</th>
            <td><code>{base}/tag/sample-tag/</code></td>
          </tr>
        </tbody>
      </table>
      <p className="description">
        To move a URL, change the slug in the editor and add a 301 under <Link href="/admin/rank-math/redirections/">Rank Math › Redirections</Link>.
      </p>
    </div>
  );
}
