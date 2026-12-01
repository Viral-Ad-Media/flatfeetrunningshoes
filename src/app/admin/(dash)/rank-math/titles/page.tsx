import type { Metadata } from "next";
import { SettingsForm } from "@/components/admin/settings-form";
import { requireCap } from "@/lib/admin";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Titles & Meta" };

export default async function Titles() {
  await requireCap("manage_options");
  const s = await getSettings();
  return (
    <div className="wrap">
      <h1>Rank Math SEO › Titles &amp; Meta</h1>
      <SettingsForm>
        <table className="form-table" role="presentation">
          <tbody>
            <tr>
              <th>Separator Character</th>
              <td style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {["-", "–", "—", "|", "•", "·", "»", "/"].map((c) => (
                  <label key={c} className="button" style={{ minWidth: 36, justifyContent: "center" }}>
                    <input type="radio" name="title_separator" value={c} defaultChecked={s.title_separator === c} style={{ marginRight: 4 }} />
                    {c}
                  </label>
                ))}
              </td>
            </tr>
            <tr>
              <th><label htmlFor="tpl">Single Post Title</label></th>
              <td>
                <input id="tpl" name="post_title_template" type="text" className="regular-text" defaultValue={s.post_title_template} />
                <p className="description">Default SEO title when a post has none. Variables: %title% %sep% %sitename% %tagline% %currentyear%.</p>
              </td>
            </tr>
            <tr>
              <th><label htmlFor="schema">Default Schema Type</label></th>
              <td>
                <select id="schema" name="default_schema" defaultValue={s.default_schema}>
                  {["Article", "BlogPosting", "NewsArticle", "None"].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </td>
            </tr>
          </tbody>
        </table>
      </SettingsForm>
    </div>
  );
}
