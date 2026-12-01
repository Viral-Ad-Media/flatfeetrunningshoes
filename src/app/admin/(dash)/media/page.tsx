import type { Metadata } from "next";
import { MediaLibrary } from "@/components/admin/media-library";
import { requireCap } from "@/lib/admin";
import { getLibrary } from "@/lib/media";

export const metadata: Metadata = { title: "Media Library" };

export default async function Media() {
  await requireCap("upload_files");
  return (
    <div className="wrap">
      <h1 className="wp-heading-inline">Media Library</h1>
      <MediaLibrary items={await getLibrary()} />
    </div>
  );
}
