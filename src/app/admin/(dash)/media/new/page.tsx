import type { Metadata } from "next";
import Link from "next/link";
import { MediaUploader } from "@/components/admin/media-library";
import { requireCap } from "@/lib/admin";

export const metadata: Metadata = { title: "Upload New Media" };

export default async function NewMedia() {
  await requireCap("upload_files");
  return (
    <div className="wrap">
      <h1>Upload New Media</h1>
      <MediaUploader />
      <p>
        <Link href="/admin/media/">Go to the Media Library</Link>
      </p>
    </div>
  );
}
