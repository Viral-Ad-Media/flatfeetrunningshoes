/** WordPress roles and the capabilities this admin checks. */
export const ROLES = ["administrator", "editor", "author", "contributor", "subscriber"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  administrator: "Administrator",
  editor: "Editor",
  author: "Author",
  contributor: "Contributor",
  subscriber: "Subscriber",
};

export type Cap =
  | "read"
  | "edit_posts"
  | "publish_posts"
  | "edit_others_posts"
  | "upload_files"
  | "edit_pages"
  | "manage_categories"
  | "manage_products"
  | "list_users"
  | "manage_options";

const CAPS: Record<Role, Cap[]> = {
  administrator: ["read", "edit_posts", "publish_posts", "edit_others_posts", "upload_files", "edit_pages", "manage_categories", "manage_products", "list_users", "manage_options"],
  editor: ["read", "edit_posts", "publish_posts", "edit_others_posts", "upload_files", "edit_pages", "manage_categories", "manage_products"],
  author: ["read", "edit_posts", "publish_posts", "upload_files"],
  contributor: ["read", "edit_posts"],
  subscriber: ["read"],
};

export function asRole(r: string | null | undefined): Role {
  return (ROLES as readonly string[]).includes(r ?? "") ? (r as Role) : "subscriber";
}

export function can(role: Role, cap: Cap) {
  return CAPS[role].includes(cap);
}
