import { useCallback } from "react";

/**
 * IN-APP PURCHASE DISABLED on native — memberships are bought on plshowet.dk and
 * the database is the source of truth for entitlement. The app reads whether
 * someone is a member; it never sells anything.
 *
 * This is a `.native` twin rather than an edit to `useSubscribe.ts`, because that
 * file has no web counterpart and is imported by the website's screens too —
 * changing it would change plshowet.dk. Metro resolves this file on iOS and
 * Android only, so the site keeps its working paywall untouched.
 *
 * It exists because three of the components that call `subscribe()` —
 * `fixtures/Countdown`, `fixtures/MatchStats` and `settings/SettingsToggle` —
 * are likewise shared with the site and cannot be edited directly. Neutralising
 * the hook is what turns those into no-ops on the app without touching them.
 *
 * Deliberately silent: no alert, no navigation, and no mention of where to
 * subscribe. An app that simply does not offer a purchase is accepted; one that
 * routes users to an external purchase flow is what App Store guideline 3.1.1
 * refuses.
 *
 * TO RESTORE IN-APP PURCHASE: delete this file. `useSubscribe.ts` is unmodified
 * and takes over again immediately.
 */
export function useSubscribe() {
  return useCallback((_trackingOptions: object = {}) => {
    /* No paywall to open. Callers treat this as fire-and-forget, so returning
       without doing anything is safe at every call site. */
  }, []);
}
