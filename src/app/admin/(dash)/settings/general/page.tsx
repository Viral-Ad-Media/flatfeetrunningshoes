import type { Metadata } from "next";
import { SettingsForm } from "@/components/admin/settings-form";
import { requireCap } from "@/lib/admin";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "General Settings" };

const ZONES = ["America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "Europe/London", "Europe/Berlin", "Africa/Lagos", "Asia/Dubai", "Asia/Kolkata", "Australia/Sydney", "UTC"];

export default async function General() {
  await requireCap("manage_options");
  const s = await getSettings();
  return (
    <div className="wrap">
      <h1>General Settings</h1>
      <SettingsForm>
        <table className="form-table" role="presentation">
          <tbody>
            <tr>
              <th><label htmlFor="blogname">Site Title</label></th>
              <td><input id="blogname" name="blogname" type="text" className="regular-text" defaultValue={s.blogname} /></td>
            </tr>
            <tr>
              <th><label htmlFor="blogdescription">Tagline</label></th>
              <td>
                <input id="blogdescription" name="blogdescription" type="text" className="regular-text" defaultValue={s.blogdescription} />
                <p className="description">In a few words, explain what this site is about. Used as the default meta description.</p>
              </td>
            </tr>
            <tr>
              <th><label htmlFor="siteurl">Site Address (URL)</label></th>
              <td>
                <input id="siteurl" name="siteurl" type="url" className="regular-text" defaultValue={s.siteurl} />
                <p className="description">Used in the snippet preview and SEO analysis. Canonical URLs come from NEXT_PUBLIC_SITE_URL.</p>
              </td>
            </tr>
            <tr>
              <th><label htmlFor="admin_email">Administration Email Address</label></th>
              <td><input id="admin_email" name="admin_email" type="email" className="regular-text" defaultValue={s.admin_email} /></td>
            </tr>
            <tr>
              <th><label htmlFor="timezone">Timezone</label></th>
              <td>
                <select id="timezone" name="timezone" defaultValue={s.timezone}>
                  {ZONES.map((z) => (
                    <option key={z}>{z}</option>
                  ))}
                </select>
              </td>
            </tr>
            <tr>
              <th>Date Format</th>
              <td>
                {[
                  ["F j, Y", "November 30, 2026"],
                  ["Y-m-d", "2026-11-30"],
                  ["m/d/Y", "11/30/2026"],
                  ["d/m/Y", "30/11/2026"],
                ].map(([f, ex]) => (
                  <label key={f} style={{ display: "block", margin: "4px 0" }}>
                    <input type="radio" name="date_format" value={f} defaultChecked={s.date_format === f} /> {ex} <code>{f}</code>
                  </label>
                ))}
              </td>
            </tr>
          </tbody>
        </table>
      </SettingsForm>
    </div>
  );
}
