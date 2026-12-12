import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";

/**
 * Keeps the Supabase project awake.
 *
 * The free tier pauses a project after about a week without database
 * activity, and a paused project has no DNS — the site still loads, but every
 * page past sign-in fails. That happened in December 2026 after a quiet stretch.
 * Vercel Cron calls this once a day (`vercel.json`), which is activity enough.
 *
 * It reads a real table rather than `SELECT 1`, so the visit is unmistakably
 * the database being used, and it answers with nothing but whether that
 * worked.
 *
 * When `CRON_SECRET` is set in Vercel, Vercel sends it as a bearer token and
 * anyone else is turned away. The query is harmless either way; the secret
 * only stops strangers from making the database do work.
 */
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  try {
    await db().query("SELECT count(*) FROM person");
    return NextResponse.json({ ok: true });
  } catch (error) {
    // Logged, not returned: the error can carry the database host.
    console.error("keep-alive: database unreachable", error);
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}
