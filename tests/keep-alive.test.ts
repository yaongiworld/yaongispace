import { afterAll, afterEach, beforeAll, expect, test } from "vitest";
import type { Client } from "pg";
import type { Pool } from "pg";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { NextRequest } from "next/server";
import { TEST_DATABASE_URL, migrate } from "./db";

/**
 * The route Vercel Cron calls so the Supabase project never pauses again.
 * Run against the real test database: the only thing this route does is
 * reach Postgres, so a mocked one would test nothing.
 */

let db: Client;
let route: typeof import("@/app/api/keep-alive/route");

const call = (headers: Record<string, string> = {}) =>
  route.GET(new NextRequest("http://localhost/api/keep-alive", { headers }));

beforeAll(async () => {
  db = await migrate();
  process.env.DATABASE_URL = TEST_DATABASE_URL;
  route = await import("@/app/api/keep-alive/route");
});

afterEach(() => {
  delete process.env.CRON_SECRET;
});

afterAll(async () => {
  await db?.end();
  const globalForDb = globalThis as unknown as { yaongiPool?: Pool };
  await globalForDb.yaongiPool?.end();
  globalForDb.yaongiPool = undefined;
});

test("it reaches the database and says so", async () => {
  const res = await call();
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ ok: true });
});

test("with CRON_SECRET set, only Vercel's bearer token gets through", async () => {
  process.env.CRON_SECRET = "s3cret";

  expect((await call()).status).toBe(401);
  expect((await call({ authorization: "Bearer wrong" })).status).toBe(401);
  expect((await call({ authorization: "Bearer s3cret" })).status).toBe(200);
});

test("Vercel is told to call it daily — a week of quiet is what pauses the project", () => {
  const config = JSON.parse(
    readFileSync(join(import.meta.dirname, "..", "vercel.json"), "utf8"),
  ) as { crons?: { path: string; schedule: string }[] };

  const cron = config.crons?.find((c) => c.path === "/api/keep-alive");
  expect(cron).toBeDefined();
  // Minute, hour, then every day of every month, every weekday.
  expect(cron!.schedule.split(" ").slice(2)).toEqual(["*", "*", "*"]);
});
