import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  ADMIN_SESSION_TTL_MS,
  checkAdminPassword,
  signAdminSession,
} from "@/lib/admin-session";
import { fail } from "@/lib/api";
import { allowRequest, clientIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  if (!process.env.ADMIN_PASSWORD || !process.env.ADMIN_SESSION_SECRET) {
    return fail("Admin login is not configured yet.", 503);
  }
  // The second limit covers everyone together, in case an attacker hides
  // behind many addresses.
  const allowed =
    (await allowRequest(`admin:${clientIp(request)}`, 8, 900)) &&
    (await allowRequest("admin:all", 60, 900));
  if (!allowed) {
    return fail("Too many attempts. Please wait fifteen minutes.", 429);
  }

  const body = await request.json().catch(() => null);
  const password = typeof body?.password === "string" ? body.password : "";
  if (!checkAdminPassword(password)) return fail("Incorrect password.", 401);

  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_COOKIE_NAME, signAdminSession(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: ADMIN_SESSION_TTL_MS / 1000,
  });
  return response;
}
