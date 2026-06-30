import { Profile } from "@/types/Profile";

export const isMember = (profile?: Pick<Profile, "is_member" | "is_legacy_member"> | null) => {
  if (!profile) return false;

  return profile.is_member || profile.is_legacy_member || false;
};