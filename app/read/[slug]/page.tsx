import { redirect } from "next/navigation";

type Props = { params: Promise<{ slug: string }> };

// Old reading links and bookmarks.
export default async function ReadPage({ params }: Props) {
  redirect(`/library?book=${encodeURIComponent((await params).slug)}`);
}
