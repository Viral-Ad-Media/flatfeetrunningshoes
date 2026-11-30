import type { Metadata } from "next";
import { SignInForm } from "./sign-in-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Log In" };

export default async function SignInPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const configured = !!process.env.DATABASE_URL;
  if (!configured || sp.setup) {
    return (
      <div className="message">
        The database isn&apos;t connected yet. Add <code>DATABASE_URL</code>, <code>BETTER_AUTH_SECRET</code> and{" "}
        <code>ADMIN_EMAILS</code> to the environment, then run <code>npm run db:push</code> and <code>npm run db:seed</code>.
      </div>
    );
  }
  return (
    <SignInForm
      notice={
        sp.loggedout ? "You are now logged out." : sp.reset ? "Your password has been reset. You can log in now." : sp.checkemail ? "Check your email for the confirmation link." : undefined
      }
    />
  );
}
