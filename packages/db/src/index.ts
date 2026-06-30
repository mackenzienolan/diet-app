import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as authSchema from "./auth-schema";
import * as schema from "./schema";

export const DB_VERSION = "0.1.0";

export function createDb(connectionString: string) {
  const pool = new pg.Pool({ connectionString });
  return drizzle(pool, { schema: { ...schema, ...authSchema } });
}

export { schema, authSchema };
export * from "./schema";
export * from "./auth-schema";
