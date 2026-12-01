import fs from "node:fs";
import path from "node:path";

const MIME: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", avif: "image/avif" };

/** Files shipped in public/uploads. They are added to the media table by `npm run db:seed`. */
export function bundledUploads() {
  const root = path.join(process.cwd(), "public", "uploads");
  const out: { url: string; filename: string; mime: string; size: number; mtime: Date }[] = [];
  const walk = (dir: string) => {
    if (!fs.existsSync(dir)) return;
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full);
      else {
        const ext = e.name.split(".").pop()?.toLowerCase() ?? "";
        if (!MIME[ext]) continue;
        const st = fs.statSync(full);
        out.push({ url: "/uploads/" + path.relative(root, full).split(path.sep).join("/"), filename: e.name, mime: MIME[ext], size: st.size, mtime: st.mtime });
      }
    }
  };
  walk(root);
  return out;
}
