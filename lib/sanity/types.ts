import type { PortableTextBlock } from "@portabletext/types";
import type { ImageRef } from "./image";

export type SanityProgram = {
  _id: string;
  title: string;
  emoji?: string;
  description: string;
  image?: ImageRef;
};

export type SanityFocusArea = {
  _id: string;
  title: string;
  emoji?: string;
  description?: string;
  image?: ImageRef;
};

export type SanityFreeResource = {
  _id: string;
  title: string;
  emoji?: string;
  description: string;
  image?: ImageRef;
  link?: string;
};

export type SanityCoreValue = {
  _id: string;
  title: string;
  description: string;
};

export type SanityTestimony = {
  _id: string;
  title: string;
  slug: string;
  authorName: string;
  programTag?: string;
  coverImage?: ImageRef;
  excerpt: string;
  body?: PortableTextBlock[];
  publishedAt: string;
};

export type SanityBook = {
  _id: string;
  title: string;
  slug: string;
  cover?: ImageRef;
  description: string;
  priceKes: number;
  ebookPageCount?: number;
  /** Set once every page is stored encrypted. */
  protectedAt?: string;
  /** Old-style upload. Removed on re-upload. */
  ebookFile?: { asset?: { _ref?: string; url?: string } };
};

export type SanityProduct = {
  _id: string;
  title: string;
  slug: string;
  category: string;
  description: string;
  priceKes: number;
  images?: ImageRef[];
  sizes?: string[];
  colours?: string[];
  inStock: boolean;
};

export type ContactSubmission = {
  _id: string;
  _type: "contactSubmission";
  name: string;
  email: string;
  phone?: string;
  interest?: string;
  message: string;
  submittedAt: string;
};

/** Payment records written by the first version of the site. */
export type LegacyDonation = {
  _id: string;
  _type: "donation";
  reference?: string;
  donorName?: string;
  donorEmail?: string;
  amountKes?: number;
  kind?: string;
  bookTitle?: string;
  paidAt?: string;
};

export type SanityEbookPage = {
  _id: string;
  pageNumber: number;
  image?: { asset?: { url?: string } };
};

export type Stat = { number: string; label: string };

export type SiteSettings = {
  heroImages: ImageRef[];
  heroStats: Stat[];
  founderName: string;
  founderPhoto?: ImageRef;
  founderBio?: PortableTextBlock[];
  contactEmail?: string;
  /** Digits only, e.g. 254712345678. Falls back to WHATSAPP_NUMBER. */
  whatsappNumber?: string;
  deliveryFeeKes: number;
  missionVisionPhoto?: ImageRef;
  missionVisionVideo?: { asset?: { url?: string } };
  contactHeroPhoto?: ImageRef;
  contactHeroVideo?: { asset?: { url?: string } };
};
