import { APP_NAME, APP_TAGLINE } from "@/constants";

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://freetempshare.vercel.app";

export const SITE_NAME = APP_NAME;

export const SITE_DESCRIPTION = APP_TAGLINE;

export const SEO_KEYWORDS = [
  "free document share online",
  "free doc share",
  "share documents online free",
  "temporary file sharing",
  "free file share no login",
  "instant document sharing",
  "share files without account",
  "free online file transfer",
  "temporary document upload",
  "secure file share link",
  "TempShare",
] as const;

export const OG_IMAGE_PATH = "/og-image.png";
