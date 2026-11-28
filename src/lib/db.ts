import { PrismaClient } from "@prisma/client";
import { PrismaD1 } from "@prisma/adapter-d1";
import { getCloudflareContext } from "@opennextjs/cloudflare";

const globalForPrisma = globalThis as unknown as {
  localPrisma: PrismaClient | undefined;
  d1Prisma: PrismaClient | undefined;
  lastD1: unknown;
};

function getLocalPrisma(): PrismaClient {
  if (!globalForPrisma.localPrisma) {
    globalForPrisma.localPrisma = new PrismaClient({
      log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
    });
  }
  return globalForPrisma.localPrisma;
}

function resolvePrismaClient(): PrismaClient {
  try {
    const ctx = getCloudflareContext();
    const d1 = (ctx?.env as { DB?: unknown } | undefined)?.DB;
    if (d1) {
      if (!globalForPrisma.d1Prisma || globalForPrisma.lastD1 !== d1) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const adapter = new PrismaD1(d1 as any);
        globalForPrisma.d1Prisma = new PrismaClient({ adapter });
        globalForPrisma.lastD1 = d1;
      }
      return globalForPrisma.d1Prisma;
    }
  } catch {
    // Fora do runtime Cloudflare Workers (ex: next dev, vitest, seed.ts), usa SQLite local
  }
  return getLocalPrisma();
}

export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop, receiver) {
    const client = resolvePrismaClient();
    const value = Reflect.get(client, prop, receiver);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
