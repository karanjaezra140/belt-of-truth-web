import { NextResponse } from "next/server";
import { sha256 } from "@/lib/crypto";
import { setReaderCookie, type AccessRecord } from "@/lib/reader";
import { sanityWriteClient } from "@/lib/sanity/client";
import { SITE_URL } from "@/lib/site-config";

// Links emailed by the first version of the site. New emails use
// /api/library/enter, but buyers may still open the old ones.
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const token = params.get("token");
  const target = new URL("/library", SITE_URL);

  const access =
    token && sanityWriteClient
      ? await sanityWriteClient.fetch<AccessRecord | null>(
          `*[_type == "ebookAccess" && tokenHash == $hash && revoked != true][0]`,
          { hash: sha256(token) }
        )
      : null;

  if (!access) {
    target.searchParams.set("notice", "expired");
    return NextResponse.redirect(target, 303);
  }

  const book = params.get("book");
  if (book) target.searchParams.set("book", book);
  const response = NextResponse.redirect(target, 303);
  setReaderCookie(response, access.buyerEmail);
  return response;
}
