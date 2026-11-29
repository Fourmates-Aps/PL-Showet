// import '@tanstack/react-query'
import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient();

type FixturesQueryKey =
  | "fixtures_matches"
  | "fixtures_public_matches"
  | "fixtures_submissions"
  | "fixtures_season"
  | "fixtures_seasons"
  | "fixtures_rounds"
  | "fixtures_stats_round"
  | "fixtures_stats_overall"
  | "fixtures_leagues"
  | "fixtures_league_round"
  | "fixtures_leagues_search"
  | "fixtures_current_round_stats"
  | "fixtures_round_rankings"
  | "fixtures_round_prizes"
  | "fixtures_main_prizes"
  | "fixtures_stats"
  | "fixtures_lifetime_stats"
  | "fixtures_latest_active_round_number"
  | "fixtures_match_prediction_stats"
  | "fixtures_round_prediction_stats"
  | "fixtures_round_players"
  | "fixtures_player_vote_stats"
  | "fixtures_player_vote_round"
  | "fixtures_player_vote_winners"
  | "fixtures_dashboard";

type SubscriptionQueryKey = "subscription_management_url" | "subscription_entitlements" | "legacy_subscription" | "spotify_link";

type ProfileQueryKey = "profile" | "followers" | "following";

type ContentQueryKey = "episodes" | "content" | "public_content" | "collection" | "episodes_by_collection" | "podcast_categories";

type ConfigQueryKey = "config";

type ClubQueryKey = "clubs";

type NotificationQueryKey = "notifications";

type MembershipQueryKey = "membership_benefits";

type QuizQueryKey = "quiz";

type TravelQueryKey = "travel_deals" | "club_backgrounds" | "travel_club_backgrounds" | "discount_codes" | "draws";

export type QueryKey = [
  (
    | FixturesQueryKey
    | SubscriptionQueryKey
    | ProfileQueryKey
    | ContentQueryKey
    | ConfigQueryKey
    | ClubQueryKey
    | NotificationQueryKey
    | MembershipQueryKey
    | QuizQueryKey
    | TravelQueryKey
  ),
  ...ReadonlyArray<unknown>,
];

declare module "@tanstack/react-query" {
  interface Register {
    queryKey: QueryKey;
    mutationKey: QueryKey;
  }
}
