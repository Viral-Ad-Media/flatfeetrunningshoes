import type { Metadata } from "next";
import { requireCap } from "@/lib/admin";
import { ImportForm } from "./import-form";

export const metadata: Metadata = { title: "Import" };

export default async function ImportPage() {
  await requireCap("manage_options");
  return (
    <div className="wrap">
      <h1>Import</h1>
      <p>Upload a file made with Tools › Export. Posts, pages, categories, tags, products, redirections and settings are added, and items that already exist with the same slug are updated.</p>
      <div className="postbox" style={{ maxWidth: 640 }}>
        <h2 className="hndle">Flat Feet JSON importer</h2>
        <div className="inside">
          <ImportForm />
        </div>
      </div>
    </div>
  );
}
