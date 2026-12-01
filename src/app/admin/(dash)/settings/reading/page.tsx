import type { Metadata } from "next";
import { SettingsForm } from "@/components/admin/settings-form";
import { requireCap } from "@/lib/admin";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Reading Settings" };

export default async function Reading() {
  await requireCap("manage_options");
  const s = await getSettings();
  return (
    <div className="wrap">
      <h1>Reading Settings</h1>
      <SettingsForm>
        <input type="hidden" name="_checkbox_blog_public" value="1" />
        <table className="form-table" role="presentation">
          <tbody>
            <tr>
              <th><label htmlFor="posts_per_page">Blog pages show at most</label></th>
              <td>
                <input id="posts_per_page" name="posts_per_page" type="number" min={1} max={50} className="small-text" defaultValue={s.posts_per_page} /> posts
              </td>
            </tr>
            <tr>
              <th>Search engine visibility</th>
              <td>
                <label>
                  <input type="checkbox" name="blog_public" value="0" defaultChecked={s.blog_public === "0"} /> Discourage search engines from indexing this site
                </label>
                <p className="description">It is up to search engines to honor this request. Adds noindex to every page and blocks crawling in robots.txt.</p>
              </td>
            </tr>
          </tbody>
        </table>
      </SettingsForm>
    </div>
  );
}
