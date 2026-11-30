"use client";

import { uploadChunk } from "@/app/admin/(dash)/media/actions";
import type { LibraryItem } from "@/lib/media";
import { CHUNK_BYTES } from "@/lib/upload-constants";

/** Uploads a file in 3 MB pieces so files larger than the host's request limit still work. */
export async function uploadFile(file: File, onProgress?: (pct: number) => void): Promise<LibraryItem> {
  const total = Math.max(1, Math.ceil(file.size / CHUNK_BYTES));
  const uploadId = crypto.randomUUID();
  for (let i = 0; i < total; i++) {
    const fd = new FormData();
    fd.set("uploadId", uploadId);
    fd.set("index", String(i));
    fd.set("total", String(total));
    fd.set("filename", file.name);
    fd.set("mime", file.type);
    fd.set("chunk", file.slice(i * CHUNK_BYTES, (i + 1) * CHUNK_BYTES));
    const res = await uploadChunk(fd);
    if ("error" in res) throw new Error(res.error);
    onProgress?.(Math.round(((i + 1) / total) * 100));
    if (res.done) return res.item;
  }
  throw new Error("Upload did not finish.");
}
