import { NextResponse } from "next/server";
import { clearReaderCookie } from "@/lib/reader";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  clearReaderCookie(response);
  return response;
}
