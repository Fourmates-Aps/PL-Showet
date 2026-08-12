import type { Episode } from "@/types/Content";

export type AccessType = "free" | "member" | "audio_free_video_premium";
export type Format = "audio" | "video";

type Flags = Pick<Episode, "premium" | "video_premium">;

export const accessTypeOf = (e: Flags): AccessType => {
  const audioPremium = !!e.premium;
  const videoPremium = !!e.video_premium;
  if (!audioPremium && !videoPremium) return "free";
  if (!audioPremium && videoPremium) return "audio_free_video_premium";
  return "member"; // both premium, or the unusual audio-only-premium — gate everything.
};

export const flagsForAccessType = (t: AccessType): { premium: boolean; video_premium: boolean } => {
  switch (t) {
    case "free":
      return { premium: false, video_premium: false };
    case "audio_free_video_premium":
      return { premium: false, video_premium: true };
    case "member":
      return { premium: true, video_premium: true };
  }
};

export const isFormatPremium = (e: Flags, format: Format): boolean => (format === "audio" ? !!e.premium : !!e.premium || !!e.video_premium);

export const canPlayFormat = (e: Flags, format: Format, isMember: boolean): boolean => !isFormatPremium(e, format) || isMember;
