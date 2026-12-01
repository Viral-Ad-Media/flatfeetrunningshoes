"use client";

import Link from "next/link";
import { useActionState } from "react";
import { quickDraft } from "@/app/admin/(dash)/settings/actions";

export function QuickDraft() {
  const [state, action, pending] = useActionState(quickDraft, {});
  return (
    <form action={action}>
      {state.ok && (
        <p className="notice notice-success" style={{ padding: 8 }}>
          Draft saved. <Link href={`/admin/posts/${state.id}/`}>Edit Post</Link>
        </p>
      )}
      {state.error && <p style={{ color: "#d63638" }}>{state.error}</p>}
      <label style={{ display: "block", marginBottom: 4 }} htmlFor="qd-title">
        Title
      </label>
      <input id="qd-title" name="title" type="text" className="large-text" autoComplete="off" />
      <label style={{ display: "block", margin: "10px 0 4px" }} htmlFor="qd-content">
        Content
      </label>
      <textarea id="qd-content" name="content" rows={3} className="large-text" placeholder="What's on your mind?" />
      <p>
        <button className="button button-primary" disabled={pending}>
          Save Draft
        </button>
      </p>
    </form>
  );
}
