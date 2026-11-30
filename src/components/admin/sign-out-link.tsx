"use client";

import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export function SignOutLink() {
  const router = useRouter();
  return (
    <a
      href="/admin/sign-in/?loggedout=true"
      onClick={async (e) => {
        e.preventDefault();
        await authClient.signOut();
        router.push("/admin/sign-in/?loggedout=true");
        router.refresh();
      }}
    >
      Log Out
    </a>
  );
}
