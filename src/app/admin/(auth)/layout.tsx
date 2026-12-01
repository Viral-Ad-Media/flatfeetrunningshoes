import Link from "next/link";
import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="login">
      <div id="login">
        <h1>
          <Link href="/" aria-label="Back to the site">
            <Logo />
          </Link>
        </h1>
        {children}
        <p id="backtoblog">
          <Link href="/">← Go to Flat Feet Running Shoes</Link>
        </p>
      </div>
    </div>
  );
}
