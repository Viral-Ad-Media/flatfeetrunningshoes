import type { Metadata } from "next";
import { NewUserForm } from "@/components/admin/user-forms";
import { requireCap } from "@/lib/admin";

export const metadata: Metadata = { title: "Add New User" };

export default async function NewUser() {
  await requireCap("list_users");
  return (
    <div className="wrap">
      <h1>Add New User</h1>
      <NewUserForm />
    </div>
  );
}
