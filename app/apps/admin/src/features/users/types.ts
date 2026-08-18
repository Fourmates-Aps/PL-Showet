import type { RevenueCatStatus } from '@/lib/revenuecat';

/** Row shape for the user list table. */
export interface UserRow {
  id: string;
  full_name: string | null;
  public_name: string | null;
  username: string | null;
  email: string | null;
  avatar_url: string | null;
  is_member: boolean;
  is_legacy_member: boolean;
  fan_of: string | null;
  created_at: string | null;
}

export interface UsersListResponse {
  rows: UserRow[];
  total: number;
  page: number;
  pageSize: number;
}

/** Membership filter for the list. */
export type MembershipFilter = 'all' | 'member' | 'free' | 'revenuecat' | 'legacy';

export interface LegacySubscription {
  state: string | null;
  renewing: boolean | null;
  start_date: string | null;
  next_period_start_date: string | null;
  renewals: number | null;
}

export interface UserActivity {
  fixturesSubmissions: number;
  drawWins: number;
  followers: number;
  following: number;
}

/** Full detail returned by GET /api/users/[id]. */
export interface UserDetail {
  profile: UserRow & {
    birth_year: number | null;
    fan_since: string | null;
    updated_at: string | null;
    legacy_uid: string | null;
    migrated: boolean | null;
  };
  legacy: LegacySubscription | null;
  revenueCat: RevenueCatStatus;
  activity: UserActivity;
}

/** Fields the PATCH endpoint accepts. */
export interface UserUpdate {
  full_name?: string | null;
  public_name?: string | null;
  username?: string | null;
  email?: string | null;
  fan_of?: string | null;
  birth_year?: number | null;
  is_member?: boolean;
  is_legacy_member?: boolean;
}
