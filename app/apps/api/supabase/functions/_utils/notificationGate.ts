// Decides whether a given notification TYPE may be broadcast right now, based on
// the admin's per-category kill-switches (public.notification_settings).
//
// Scope: this gate governs ONLY the 4 toggle categories below. A notification
// type that is NOT one of those categories (e.g. fixtures_correct_result,
// fixtures_round_summary, new_episode, promotional, or any future type) is
// UNGATED and always sent — the kill-switch must never silently kill traffic it
// does not own.
//
// Within a gated category the gate is FAIL-CLOSED: if the settings row is
// missing or unreadable, suppress (a delayed push is recoverable; an
// un-recallable blast to the wrong users is not).

export type Category = "fixtures" | "player_vote" | "prize_draw" | "quiz";

/** The notification types this feature gates, mapped to their toggle category.
 *  Anything absent here is ungated (always sent). */
export const CATEGORY_OF: Record<string, Category> = {
  fixtures_before_match_start: "fixtures",
  fixtures_deadline: "fixtures",
  fixtures_new_round: "fixtures",
  fixtures_player_vote: "player_vote",
  prize_draw_soon: "prize_draw",
  prize_draw_result: "prize_draw",
  quiz: "quiz",
};

export type SendReason =
  | "enabled" // gated category, switched on
  | "ungated" // not one of the 4 categories → always send
  | "category_disabled" // gated category, switched off
  | "setting_missing"; // gated category, settings unreadable → fail-closed

export interface SendDecision {
  send: boolean;
  reason: SendReason;
}

/**
 * @param type     the notification type passed to sendNotifications().
 * @param settings enabled-by-category map, or null when the settings read
 *                 failed / returned nothing.
 */
export function decideSend(type: string, settings: Record<Category, boolean> | null): SendDecision {
  // Own-property check: a prototype key ("constructor", "toString") is NOT a gated type.
  if (!Object.hasOwn(CATEGORY_OF, type)) return { send: true, reason: "ungated" };
  const category = CATEGORY_OF[type];
  if (!settings) return { send: false, reason: "setting_missing" };
  if (settings[category] === true) return { send: true, reason: "enabled" };
  if (settings[category] === false) return { send: false, reason: "category_disabled" };
  // Partial map (this category's row missing) → fail-closed, same as no settings.
  return { send: false, reason: "setting_missing" };
}
