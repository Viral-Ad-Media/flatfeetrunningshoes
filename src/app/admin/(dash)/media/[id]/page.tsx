import type { Metadata } from "next";
import Link from "next/link";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { requireDb } from "@/db";
import { media } from "@/db/schema";
import { AttachmentEditor } from "@/components/admin/image-editor";
import { requireCap } from "@/lib/admin";

export const metadata: Metadata = { title: "Edit Media" };

export default async function EditMedia({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ edited?: string }> }) {
  await requireCap("upload_files");
  const { id } = await params;
  const { edited } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [r] = await requireDb()
    .select({ id: media.id, url: media.url, filename: media.filename, mime: media.mime, size: media.size, alt: media.alt, title: media.title, caption: media.caption, createdAt: media.createdAt })
    .from(media)
    .where(eq(media.id, id));
  if (!r) notFound();
  return (
    <div className="wrap">
      <h1 className="wp-heading-inline">Edit Media</h1>
      <Link href="/admin/media/new/" className="page-title-action">
        Add New Media File
      </Link>
      <hr className="wp-header-end" />
      {edited && (
        <div className="notice notice-success">
          <p>Image saved as a new file. The original is still in the library.</p>
        </div>
      )}
      <AttachmentEditor item={{ ...r, createdAt: r.createdAt.toISOString() }} />
    </div>
  );
}
