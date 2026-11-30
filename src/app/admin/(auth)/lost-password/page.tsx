"use client";

import Link from "next/link";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export default function LostPassword() {
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const email = String(new FormData(e.currentTarget).get("email"));
    const res = await authClient.requestPasswordReset({ email, redirectTo: "/admin/reset-password/" });
    setPending(false);
    if (res.error && res.error.status !== 404) return setError(res.error.message ?? "Could not send the email.");
    setSent(true);
  }

  return (
    <>
      <p className="message">
        {sent
          ? "If that email address has an account, a link to reset your password is on its way. Check your inbox."
          : "Please enter your email address. You will receive an email message with instructions on how to reset your password."}
      </p>
      {error && <div id="login_error">{error}</div>}
      {!sent && (
        <form onSubmit={onSubmit}>
          <p>
            <label htmlFor="user_login">Email Address</label>
            <input id="user_login" name="email" type="email" required autoComplete="email" />
          </p>
          <button className="button button-primary button-large" style={{ width: "100%", justifyContent: "center" }} disabled={pending}>
            {pending ? "Sending…" : "Get New Password"}
          </button>
        </form>
      )}
      <p id="nav">
        <Link href="/admin/sign-in/">Log in</Link>
      </p>
    </>
  );
}
