import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeon, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;

export type Db = NeonHttpDatabase<typeof schema>;

/**
 * Neon URLs use the serverless HTTP driver. Any other Postgres URL (for example a
 * local database during development) uses node-postgres. Both expose the same
 * query builder for the selects, inserts and updates this app runs.
 */
function connect(u: string): Db {
  if (/\.neon\.tech/.test(u)) return drizzleNeon(neon(u), { schema });
  return drizzlePg(u, { schema }) as unknown as Db;
}

/** null when DATABASE_URL is not set, so the public site can still build from the bundled content. */
export const db = url ? connect(url) : null;

export function requireDb() {
  if (!db) throw new Error("DATABASE_URL is not set. Add your Neon connection string to .env.local.");
  return db;
}
