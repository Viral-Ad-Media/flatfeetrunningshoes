"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { authClient } from "@/lib/auth-client";

function ResetForm() {
  const params = useSearchParams();
  const router = useRouter();
  const token = params.get("token");
  const [error, setError] = useState<string | null>(params.get("error") ? "This password reset link is invalid or has expired." : null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const pw = String(f.get("pass1"));
    if (pw !== String(f.get("pass2"))) return setError("The passwords do not match.");
    setPending(true);
    const res = await authClient.resetPassword({ newPassword: pw, token: token ?? "" });
    setPending(false);
    if (res.error) return setError(res.error.message ?? "Could not reset the password.");
    router.push("/admin/sign-in/?reset=1");
  }

  if (!token)
    return (
      <>
        <div id="login_error">{error ?? "This password reset link is invalid or has expired."}</div>
        <p id="nav">
          <Link href="/admin/lost-password/">Request a new link</Link>
        </p>
      </>
    );

  return (
    <>
      <p className="message">Enter your new password below. Use at least 12 characters.</p>
      {error && <div id="login_error">{error}</div>}
      <form onSubmit={onSubmit}>
        <p>
          <label htmlFor="pass1">New password</label>
          <input id="pass1" name="pass1" type="password" minLength={12} required autoComplete="new-password" />
        </p>
        <p>
          <label htmlFor="pass2">Confirm new password</label>
          <input id="pass2" name="pass2" type="password" minLength={12} required autoComplete="new-password" />
        </p>
        <button className="button button-primary button-large" style={{ width: "100%", justifyContent: "center" }} disabled={pending}>
          {pending ? "Saving…" : "Save Password"}
        </button>
      </form>
    </>
  );
}

export default function ResetPassword() {
  return (
    <Suspense>
      <ResetForm />
    </Suspense>
  );
}
