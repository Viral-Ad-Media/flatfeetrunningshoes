import { count, eq } from "drizzle-orm";
import Link from "next/link";
import { requireDb } from "@/db";
import { posts } from "@/db/schema";
import { AdminMenu, MenuToggle, type MenuEntry } from "@/components/admin/admin-menu";
import { Icon } from "@/components/admin/icons";
import { SignOutLink } from "@/components/admin/sign-out-link";
import { requireUser } from "@/lib/admin";
import { can, ROLE_LABELS } from "@/lib/roles";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function DashLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const settings = await getSettings();
  const r = user.role;
  let pending = 0;
  if (can(r, "edit_others_posts")) {
    try {
      [{ n: pending }] = await requireDb().select({ n: count() }).from(posts).where(eq(posts.status, "pending"));
    } catch {}
  }

  const menu: MenuEntry[] = [
    { label: "Dashboard", href: "/admin/", icon: "dashboard", match: ["/admin/"], sub: [{ label: "Home", href: "/admin/" }] },
    { label: "-", href: "", icon: "", match: [], sub: [] },
  ];
  if (can(r, "edit_posts"))
    menu.push({
      label: "Posts",
      href: "/admin/posts/",
      icon: "posts",
      badge: pending,
      match: ["/admin/posts", "/admin/categories", "/admin/tags"],
      sub: [
        { label: "All Posts", href: "/admin/posts/" },
        { label: "Add New Post", href: "/admin/posts/new/" },
        ...(can(r, "manage_categories")
          ? [
              { label: "Categories", href: "/admin/categories/" },
              { label: "Tags", href: "/admin/tags/" },
            ]
          : []),
      ],
    });
  if (can(r, "upload_files"))
    menu.push({
      label: "Media",
      href: "/admin/media/",
      icon: "media",
      match: ["/admin/media"],
      sub: [
        { label: "Library", href: "/admin/media/" },
        { label: "Add New Media File", href: "/admin/media/new/" },
      ],
    });
  if (can(r, "edit_pages"))
    menu.push({
      label: "Pages",
      href: "/admin/pages/",
      icon: "pages",
      match: ["/admin/pages"],
      sub: [
        { label: "All Pages", href: "/admin/pages/" },
        { label: "Add New Page", href: "/admin/pages/new/" },
      ],
    });
  if (can(r, "manage_products"))
    menu.push({
      label: "Affiliate Products",
      href: "/admin/products/",
      icon: "products",
      match: ["/admin/products"],
      sub: [
        { label: "All Products", href: "/admin/products/" },
        { label: "Add New Product", href: "/admin/products/new/" },
      ],
    });
  menu.push({ label: "-", href: "", icon: "", match: [], sub: [] });
  if (can(r, "manage_options"))
    menu.push({
      label: "Appearance",
      href: "/admin/menus/",
      icon: "appearance",
      match: ["/admin/menus", "/admin/widgets"],
      sub: [
        { label: "Menus", href: "/admin/menus/" },
        { label: "Widgets", href: "/admin/widgets/" },
      ],
    });
  menu.push(
    can(r, "list_users")
      ? {
          label: "Users",
          href: "/admin/users/",
          icon: "users",
          match: ["/admin/users", "/admin/profile"],
          sub: [
            { label: "All Users", href: "/admin/users/" },
            { label: "Add New User", href: "/admin/users/new/" },
            { label: "Profile", href: "/admin/profile/" },
          ],
        }
      : { label: "Profile", href: "/admin/profile/", icon: "users", match: ["/admin/profile"], sub: [] },
  );
  if (can(r, "manage_options")) {
    menu.push(
      {
        label: "Tools",
        href: "/admin/tools/import/",
        icon: "tools",
        match: ["/admin/tools"],
        sub: [
          { label: "Import", href: "/admin/tools/import/" },
          { label: "Export", href: "/admin/tools/export/" },
        ],
      },
      {
        label: "Settings",
        href: "/admin/settings/general/",
        icon: "settings",
        match: ["/admin/settings"],
        sub: [
          { label: "General", href: "/admin/settings/general/" },
          { label: "Reading", href: "/admin/settings/reading/" },
          { label: "Permalinks", href: "/admin/settings/permalinks/" },
        ],
      },
    );
  }
  if (can(r, "edit_posts"))
    menu.push({
      label: "Rank Math SEO",
      href: "/admin/rank-math/",
      icon: "rankmath",
      match: ["/admin/rank-math"],
      sub: [
        { label: "Dashboard", href: "/admin/rank-math/" },
        ...(can(r, "manage_options")
          ? [
              { label: "Titles & Meta", href: "/admin/rank-math/titles/" },
              { label: "Redirections", href: "/admin/rank-math/redirections/" },
            ]
          : []),
      ],
    });

  const initials = (user.name || user.email).slice(0, 1).toUpperCase();

  return (
    <>
      <div id="wpadminbar">
        <MenuToggle />
        <div className="ab-menu">
          <Link href="/" className="ab-item" target="_blank">
            <Icon name="home" className="h-5 w-5 fill-current" />
            <span className="ab-label">{settings.blogname}</span>
          </Link>
          <div className="ab-sub">
            <Link href="/" target="_blank">Visit Site</Link>
          </div>
        </div>
        {can(r, "edit_posts") && (
          <div className="ab-menu">
            <Link href="/admin/posts/new/" className="ab-item">
              <Icon name="plus" className="h-5 w-5 fill-current" />
              <span className="ab-label">New</span>
            </Link>
            <div className="ab-sub">
              <Link href="/admin/posts/new/">Post</Link>
              {can(r, "upload_files") && <Link href="/admin/media/new/">Media</Link>}
              {can(r, "edit_pages") && <Link href="/admin/pages/new/">Page</Link>}
              {can(r, "manage_products") && <Link href="/admin/products/new/">Affiliate Product</Link>}
              {can(r, "list_users") && <Link href="/admin/users/new/">User</Link>}
            </div>
          </div>
        )}
        <div className="ab-right">
          <div className="ab-menu">
            <Link href="/admin/profile/" className="ab-item">
              <span className="ab-label">Howdy, {user.name || user.email}</span>
              <span className="ab-avatar">{initials}</span>
            </Link>
            <div className="ab-sub" style={{ minWidth: 220 }}>
              <div style={{ padding: "6px 12px", color: "#c3c4c7" }}>
                {user.name}
                <br />
                <small>{ROLE_LABELS[r]}</small>
              </div>
              <Link href="/admin/profile/">Edit Profile</Link>
              <SignOutLink />
            </div>
          </div>
        </div>
      </div>
      <AdminMenu items={menu} />
      <div id="wpcontent">
        <div id="wpbody-content">{children}</div>
      </div>
    </>
  );
}
