import { NextResponse } from "next/server";
import { readEmailLink, setReaderCookie } from "@/lib/reader";
import { SITE_URL } from "@/lib/site-config";

// The "Open my book" button in the purchase email lands here.
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const link = readEmailLink(params.get("t"));
  const target = new URL("/library", SITE_URL);
  if (!link) {
    target.searchParams.set("notice", "expired");
    return NextResponse.redirect(target, 303);
  }
  const book = params.get("book");
  if (book) target.searchParams.set("book", book);
  const response = NextResponse.redirect(target, 303);
  setReaderCookie(response, link.email);
  return response;
}
