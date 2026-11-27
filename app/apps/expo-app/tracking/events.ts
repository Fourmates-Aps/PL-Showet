export const events = [
  "AUTH_SIGNUP_ATTEMPT",
  "AUTH_SIGNIN_ATTEMPT",
  "AUTH_RECOVER_ATTEMPT",
  "ONBOARDING_UPLOAD_AVATAR",
  "ONBOARDING_SELECT_CLUB",
  "CONTENT_PLAY_ATTEMPT",
  "CONTENT_COLLECTION_VIEW",
  "FIXTURES_SUBMIT_ATTEMPT",
  "FIXTURES_INITIALIZE_CREATE_LEAGUE_ATTEMPT",
  "FIXTURES_FINALIZE_CREATE_LEAGUE_ATTEMPT",
  "FIXTURES_ROUND_STARTED_SUBSCRIPTION_ATTEMPT",
  "FIXTURES_NOTIFICATIONS_ENABLE_ATTEMPT",
  "SUBSCRIPTION_PAYWALL_VIEW",
  "SUBSCRIPTION_ATTEMPT",
  "SUBSCRIPTION_SUCCESS",
  "SUBSCRIPTION_ERROR",
  "SUBSCRIPTION_CANCEL_ATTEMPT",
  "SUBSCRIPTION_CANCEL_SELECT_REASON",
  "SUBSCRIPTION_CANCEL_ABORT",
  "SUBSCRIPTION_CANCEL_SUCCESS",
  "SUBSCRIPTION_CANCEL_REVERT",
  "PROMO_PRESS",
  "REJSER_OPEN_TRAVEL_SENSE",
  /* A member's Mux playback token could not be minted. Today the player quietly
     falls back to the episode's public stream; once premium public playback ids
     are revoked, that same failure means nothing plays — so this rate is the
     signal for whether revoking is safe yet. */
  "PLAYBACK_TOKEN_FAILED",
  /* A member asked for their private podcast feed URL and `member-feed-link`
     did not return one. On a free episode the button quietly falls back to the
     public feed; on a premium one there is no fallback, so the button does
     nothing — which is exactly the case this rate has to surface. */
  "MEMBER_FEED_LINK_FAILED",
] as const;
