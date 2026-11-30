"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { restoreRevision } from "@/app/admin/(dash)/content-actions";

export type Rev = { id: string; kind: string; title: string; body: string; author: string; createdAt: string };

/** Line diff (longest common subsequence), good enough for article-sized text. */
function diff(a: string[], b: string[]) {
  const n = a.length, m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out: { t: "same" | "del" | "add"; s: string }[] = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      out.push({ t: "same", s: a[i++] });
      j++;
    }
    else if (dp[i + 1][j] >= dp[i][j + 1]) out.push({ t: "del", s: a[i++] });
    else out.push({ t: "add", s: b[j++] });
  }
  while (i < n) out.push({ t: "del", s: a[i++] });
  while (j < m) out.push({ t: "add", s: b[j++] });
  return out;
}

export function RevisionsBrowser({ type, itemId, title, current, revs }: { type: string; itemId: string; title: string; current: { title: string; body: string }; revs: Rev[] }) {
  const router = useRouter();
  const [idx, setIdx] = useState(0);
  const [pending, start] = useTransition();
  const rev = revs[idx];
  const prev = revs[idx + 1] ?? null;
  const lines = useMemo(() => (rev ? diff((prev?.body ?? "").split("\n"), rev.body.split("\n")) : []), [rev, prev]);
  if (!rev) return <p>No revisions yet. Revisions are saved each time you update.</p>;
  const isCurrent = rev.body === current.body && rev.title === current.title;
  return (
    <>
      <p>
        <Link href={`/admin/${type}s/${itemId}/`}>← Go to editor</Link>
      </p>
      <div className="postbox" style={{ padding: 16 }}>
        <input type="range" min={0} max={revs.length - 1} value={revs.length - 1 - idx} onChange={(e) => setIdx(revs.length - 1 - Number(e.target.value))} style={{ width: "100%" }} aria-label="Revision" />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10, flexWrap: "wrap", gap: 8 }}>
          <div>
            <b>{rev.kind === "autosave" ? "Autosave" : "Revision"}</b> by {rev.author} · {new Date(rev.createdAt).toLocaleString()}
            {prev && <span className="description"> — compared with {new Date(prev.createdAt).toLocaleString()}</span>}
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            <button type="button" className="button" disabled={idx >= revs.length - 1} onClick={() => setIdx(idx + 1)}>Previous</button>
            <button type="button" className="button" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>Next</button>
            <button
              type="button"
              className="button button-primary"
              disabled={isCurrent || pending}
              onClick={() =>
                start(async () => {
                  await restoreRevision(rev.id);
                  router.push(`/admin/${type}s/${itemId}/`);
                })
              }
            >
              {isCurrent ? "Current Revision" : "Restore This Revision"}
            </button>
          </div>
        </div>
      </div>
      <h2 style={{ fontSize: 16 }}>Title: {prev && prev.title !== rev.title ? <><del style={{ background: "#ffe1e1" }}>{prev.title}</del> → <ins style={{ background: "#d7f5dd" }}>{rev.title}</ins></> : rev.title}</h2>
      <div style={{ background: "#fff", border: "1px solid #c3c4c7", fontFamily: "Consolas, monospace", fontSize: 13, maxHeight: "65vh", overflow: "auto" }}>
        {lines.map((l, i) => (
          <div key={i} style={{ padding: "1px 10px", whiteSpace: "pre-wrap", background: l.t === "add" ? "#d7f5dd" : l.t === "del" ? "#ffe1e1" : undefined }}>
            {l.t === "add" ? "+ " : l.t === "del" ? "− " : "  "}
            {l.s || " "}
          </div>
        ))}
      </div>
      <p className="description">Compare revisions of “{title}”. Restoring keeps the current version as a revision, so it can be undone.</p>
    </>
  );
}
