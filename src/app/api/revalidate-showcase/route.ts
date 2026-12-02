import { timingSafeEqual } from "node:crypto";

import { revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";

import { SHOWCASE_TAG } from "@/lib/showcase/feed";

// Refresh the showcase feed on demand instead of waiting for the daily
// revalidation. Point a GitHub push webhook (or a curl) at:
//
//   POST /api/revalidate-showcase     Authorization: Bearer <SHOWCASE_REVALIDATE_SECRET>
//
// The route does not exist (404) until SHOWCASE_REVALIDATE_SECRET is set.

export const dynamic = "force-dynamic";

function authorized(req: NextRequest, secret: string) {
  const given = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const a = Buffer.from(given);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(req: NextRequest) {
  const secret = process.env.SHOWCASE_REVALIDATE_SECRET;
  if (!secret) return new NextResponse(null, { status: 404 });
  if (!authorized(req, secret)) return new NextResponse(null, { status: 401 });

  revalidateTag(SHOWCASE_TAG);
  return NextResponse.json({ revalidated: true });
}
