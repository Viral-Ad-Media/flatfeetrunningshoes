import { createHmac } from "node:crypto";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { requireDb } from "@/db";
import * as schema from "@/db/schema";
import { sendEmail } from "./email";

/** These emails can always sign up and are always Administrators. Comma separated. */
const adminEmails = (process.env.ADMIN_EMAILS ?? "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

export function isAdminEmail(email: string | null | undefined) {
  return !!email && adminEmails.includes(email.toLowerCase());
}

/**
 * Header value that lets the admin's "Add New User" screen create accounts
 * while public sign-ups stay closed. Derived from the auth secret, so only
 * server code can produce it.
 */
export function internalCreateToken() {
  return createHmac("sha256", process.env.BETTER_AUTH_SECRET ?? "dev-secret").update("admin-create-user").digest("hex");
}

let instance: ReturnType<typeof createAuth> | null = null;

function createAuth() {
  return betterAuth({
    database: drizzleAdapter(requireDb(), { provider: "pg", schema }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 12,
      // Accounts made from Users > Add New must not sign the admin in as the new user.
      autoSignIn: false,
      resetPasswordTokenExpiresIn: 60 * 60,
      async sendResetPassword({ user, url }) {
        await sendEmail({
          to: user.email,
          subject: "Reset your password",
          text: `Someone asked to reset the password for ${user.email}.\n\nTo set a new password, open this link within an hour:\n${url}\n\nIf this wasn't you, ignore this email and nothing will change.`,
        });
      },
    },
    user: {
      additionalFields: {
        role: { type: "string", required: false, defaultValue: "subscriber", input: false },
        bio: { type: "string", required: false, defaultValue: "", input: false },
      },
    },
    databaseHooks: {
      user: {
        create: {
          async before(u) {
            return { data: { ...u, role: isAdminEmail(u.email) ? "administrator" : "subscriber" } };
          },
        },
      },
    },
    rateLimit: { enabled: true },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path === "/sign-up/email") {
          const email = (ctx.body as { email?: string } | undefined)?.email;
          const internal = ctx.headers?.get("x-internal-create") === internalCreateToken();
          if (!internal && !isAdminEmail(email)) {
            throw new APIError("FORBIDDEN", { message: "Sign-ups are closed." });
          }
        }
      }),
    },
    plugins: [nextCookies()],
  });
}

/** Lazily created so pages that don't need auth can build without a database. */
export function getAuth() {
  instance ??= createAuth();
  return instance;
}
