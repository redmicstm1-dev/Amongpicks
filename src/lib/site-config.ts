
// File: src/lib/site-config.ts

export interface SocialPlatformLink {
  id: "x" | "instagram" | "linkedin" | "youtube" | "tiktok";
  label: string;
  handle: string;
  url: string;
}

export const SITE_CONFIG = {
  name: "AmongPicks",

  tagline: "Smarter Picks for Tech, Power & Creative Workspaces",

  description:
    "Discover researched product insights, independent comparisons, and curated buying guides for technology, power solutions, creator desk equipment, and productivity gear.",

  contactEmail:
    process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() ||
    "hello@amongpicks.com",

  amazonDisclosureShort:
    "As an Amazon Associate, we earn from qualifying purchases.",

  amazonDisclosureFull:
    "AmongPicks is a participant in the Amazon Services LLC Associates Program, an affiliate advertising program designed to provide a means for sites to earn advertising fees by advertising and linking to Amazon.com and affiliated international Amazon storefronts. As an Amazon Associate, we earn from qualifying purchases.",
};

export function getSocialLinks(): SocialPlatformLink[] {
  const candidates: SocialPlatformLink[] = [
    {
      id: "x",
      label: "X (Twitter)",
      handle:
        process.env.NEXT_PUBLIC_SOCIAL_X_HANDLE?.trim() ||
        "@amongpicks",
      url:
        process.env.NEXT_PUBLIC_SOCIAL_X?.trim() ||
        "https://x.com/amongpicks",
    },
    {
      id: "instagram",
      label: "Instagram",
      handle:
        process.env.NEXT_PUBLIC_SOCIAL_IG_HANDLE?.trim() ||
        "@amongpicks",
      url:
        process.env.NEXT_PUBLIC_SOCIAL_INSTAGRAM?.trim() ||
        "https://instagram.com/amongpicks",
    },
    {
      id: "linkedin",
      label: "LinkedIn",
      handle:
        process.env.NEXT_PUBLIC_SOCIAL_LI_HANDLE?.trim() ||
        "company/amongpicks",
      url:
        process.env.NEXT_PUBLIC_SOCIAL_LINKEDIN?.trim() ||
        "https://linkedin.com/company/amongpicks",
    },
    {
      id: "youtube",
      label: "YouTube",
      handle:
        process.env.NEXT_PUBLIC_SOCIAL_YT_HANDLE?.trim() ||
        "@amongpicks",
      url:
        process.env.NEXT_PUBLIC_SOCIAL_YOUTUBE?.trim() ||
        "https://youtube.com/@amongpicks",
    },
    {
      id: "tiktok",
      label: "TikTok",
      handle:
        process.env.NEXT_PUBLIC_SOCIAL_TT_HANDLE?.trim() ||
        "@amongpicks",
      url:
        process.env.NEXT_PUBLIC_SOCIAL_TIKTOK?.trim() ||
        "https://tiktok.com/@amongpicks",
    },
  ];

  return candidates.filter((item) =>
    /^https?:\/\//i.test(item.url)
  );
}
