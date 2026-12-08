// File: src/lib/affiliate.ts
export const AFFILIATE_REL = "sponsored nofollow noopener noreferrer";

export function isAmazonUrl(url: string): boolean {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return (
      /(^|\.)amazon\.[a-z.]{2,}$/.test(host) ||
      host === "amzn.to" ||
      host === "a.co"
    );
  } catch {
    return false;
  }
}