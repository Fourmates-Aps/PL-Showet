/**
 * Shared rules for remembering where a listener left an episode.
 *
 * Every player — the members' player on both platforms and the public players
 * on `/player/[id]` and `/oplev-podcasts` — stores its position in the same
 * `mediaPlayer.currentTime` map, keyed by content id, which redux-persist
 * writes to AsyncStorage on native and localStorage on the web. Positions are
 * therefore per-device by design: nothing is sent to Supabase, so a signed-out
 * visitor gets the same behaviour as a member, and no account is needed.
 *
 * Two rules keep "resume" from being annoying, and both live here so the four
 * players cannot drift apart on them.
 */

/**
 * Below this, resuming is noise rather than help — the listener has barely
 * started, and dropping them ten seconds in feels like a glitch.
 */
export const MIN_RESUME_SECONDS = 10;

/**
 * Within this much of the end, the episode counts as finished: reopening it
 * should start it over rather than drop the listener into the outro.
 */
export const END_TAIL_SECONDS = 30;

/**
 * How far playback must move before the position is written again. Progress
 * events fire about four times a second in every player; without this each one
 * would be a persisted write.
 */
export const SAVE_EVERY_SECONDS = 5;

/**
 * Is this position worth writing down? Guards the progress handlers so the
 * store is not filled with near-zero values for every episode ever opened.
 */
export const isWorthSaving = (position: number): boolean =>
  Number.isFinite(position) && position >= MIN_RESUME_SECONDS;

/**
 * The second to resume at, or `null` to start from the beginning.
 *
 * `duration` may legitimately be 0 or NaN before metadata has loaded; the
 * end-of-episode rule is simply skipped then, because we cannot yet know what
 * "near the end" means. Callers that have a duration should pass it.
 *
 * `stored` of `-1` is the sentinel older builds wrote on stop. It fails the
 * `MIN_RESUME_SECONDS` test, so rehydrated state from before this change
 * resolves to "start over" rather than seeking to a negative time.
 */
export const resumePositionFor = (stored: number | null | undefined, duration?: number): number | null => {
  if (typeof stored !== "number" || !Number.isFinite(stored)) return null;
  if (stored < MIN_RESUME_SECONDS) return null;

  const hasDuration = typeof duration === "number" && Number.isFinite(duration) && duration > 0;
  if (hasDuration && stored >= duration - END_TAIL_SECONDS) return null;

  return stored;
};
