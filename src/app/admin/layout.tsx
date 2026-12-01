import type { Metadata } from "next";
import "./admin.css";

export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s ‹ Flat Feet Running Shoes — WordPress-style Admin" },
  robots: { index: false, follow: false },
};

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return <div className="wp-admin">{children}</div>;
}
