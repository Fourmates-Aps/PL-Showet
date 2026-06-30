import { Tables } from "auth/supabase/database.types";

export type Profile = Tables<"profiles">;
export type Follower = Pick<Tables<"follows">, "created_at"> & { profile: Profile };

export const placeholderProfile: Profile = {
  avatar_url: null,
  birth_year: null,
  email: null,
  fan_of: null,
  fan_since: null,
  followers: 0,
  following: 0,
  full_name: "Loading",
  id: "",
  is_member: false,
  is_legacy_member: false,
  updated_at: null,
  username: "Loading",
  created_at: null,
  legacy_uid: null,
  migrated: true,
  public_name: "Loading",
};