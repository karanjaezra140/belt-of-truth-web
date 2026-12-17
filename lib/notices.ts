export type Notice<Image = unknown> = {
  _id: string;
  title: string;
  message: string;
  emoji?: string;
  image?: Image;
  link?: string;
  linkLabel?: string;
  publishedAt: string;
  expiresAt?: string;
};

/** Only pages of this site or secure web addresses may be opened. */
export const isSafeLink = (link: string) => /^(\/(?![/\\])|https:\/\/)/.test(link);

/** Notices to show at this moment, newest first. */
export function currentNotices<Image>(notices: Notice<Image>[], now: number): Notice<Image>[] {
  return notices
    .filter(
      (n) =>
        n.title &&
        n.message &&
        Date.parse(n.publishedAt) <= now &&
        (!n.expiresAt || Date.parse(n.expiresAt) > now)
    )
    .map((n) => (n.link && !isSafeLink(n.link) ? { ...n, link: undefined } : n))
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
}