import { expo } from "@better-auth/expo";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { memoryAdapter } from "better-auth/adapters/memory";
import type { MemoryDB } from "better-auth/adapters/memory";
import { bearer } from "better-auth/plugins";
import { authSchema } from "@diet-app/db";
import type { createDb } from "@diet-app/db";

export type AuthInstance = {
  handler: (request: Request) => Response | Promise<Response>;
  api: {
    getSession: (input: { headers: Headers }) => Promise<{
      session: { id: string; expiresAt: Date | string };
      user: { id: string; email: string; name: string };
    } | null>;
  };
};

export type CreateAuthOptions = {
  secret: string;
  baseURL: string;
  database?: ReturnType<typeof createDb>;
  memoryDB?: MemoryDB;
  onUserCreated?: (user: { id: string; email: string; name: string }) => Promise<void>;
  onUserDeleted?: (userId: string) => Promise<void>;
};

export function createAuth(options: CreateAuthOptions): AuthInstance {
  const database = options.database
    ? drizzleAdapter(options.database, {
        provider: "pg",
        schema: authSchema,
      })
    : memoryAdapter(options.memoryDB ?? {});

  return betterAuth({
    secret: options.secret,
    baseURL: options.baseURL,
    basePath: "/api/auth",
    trustedOrigins: ["dietapp://", "exp://", "http://localhost:8081"],
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
    },
    plugins: [expo(), bearer()],
    database,
    databaseHooks: {
      user: {
        create: {
          after: async (user) => {
            await options.onUserCreated?.({
              id: user.id,
              email: user.email,
              name: user.name,
            });
          },
        },
        delete: {
          after: async (user) => {
            await options.onUserDeleted?.(user.id);
          },
        },
      },
    },
  }) as AuthInstance;
}

export function createTestAuth(memoryDB: MemoryDB = {}): AuthInstance {
  const db: MemoryDB = {
    user: [],
    session: [],
    account: [],
    verification: [],
    ...memoryDB,
  };
  return createAuth({
    secret: "test-secret-minimum-32-characters-long",
    baseURL: "http://localhost:3001",
    memoryDB: db,
  });
}
