"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export function SignInForm({ notice }: { notice?: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email"));
    const password = String(f.get("password"));
    if (mode === "sign-up") {
      const res = await authClient.signUp.email({ email, password, name: String(f.get("name") || email) });
      if (res.error) {
        setPending(false);
        return setError(res.error.message ?? "Something went wrong.");
      }
    }
    const res = await authClient.signIn.email({ email, password, rememberMe: f.get("rememberme") === "forever" });
    setPending(false);
    if (res.error) return setError(res.error.status === 401 ? "The email address or password is incorrect." : (res.error.message ?? "Something went wrong."));
    router.push("/admin/");
    router.refresh();
  }

  return (
    <>
      {notice && !error && <p className="message">{notice}</p>}
      {error && (
        <div id="login_error" role="alert">
          <strong>Error:</strong> {error}
        </div>
      )}
      <form onSubmit={onSubmit} name="loginform">
        {mode === "sign-up" && (
          <p>
            <label htmlFor="user_name">Name</label>
            <input id="user_name" name="name" type="text" autoComplete="name" />
          </p>
        )}
        <p>
          <label htmlFor="user_login">Email Address</label>
          <input id="user_login" name="email" type="email" required autoComplete="email" />
        </p>
        <p>
          <label htmlFor="user_pass">Password</label>
          <input
            id="user_pass"
            name="password"
            type="password"
            required
            minLength={mode === "sign-up" ? 12 : 1}
            autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
          />
        </p>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <label style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 13 }}>
            <input name="rememberme" type="checkbox" value="forever" /> Remember Me
          </label>
          <button className="button button-primary button-large" disabled={pending}>
            {pending ? "Please wait…" : mode === "sign-in" ? "Log In" : "Register"}
          </button>
        </div>
      </form>
      <p id="nav">
        <Link href="/admin/lost-password/">Lost your password?</Link>
        {" | "}
        <button type="button" className="button-link" onClick={() => setMode(mode === "sign-in" ? "sign-up" : "sign-in")}>
          {mode === "sign-in" ? "Register (site owner only)" : "Log in"}
        </button>
      </p>
    </>
  );
}
