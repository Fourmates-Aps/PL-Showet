import { useCallback, useRef } from "react";
import { useDispatch } from "@/redux";
import { mediaPlayerActions } from "@/redux/mediaPlayer.slice";
import { RootState, store } from "@/redux/store";
import { isWorthSaving, resumePositionFor, SAVE_EVERY_SECONDS } from "./playbackPosition";

/**
 * Remembering where a listener left an episode, for any player.
 *
 * Every player keeps its position in the one `mediaPlayer.currentTime` map, so
 * an episode started in the public player and reopened in the members' player
 * resumes in the same place. redux-persist writes that map to AsyncStorage on
 * native and localStorage on the web, which makes positions per-device: nothing
 * reaches Supabase, so signed-out visitors are covered without an account.
 *
 * The store is read through `store.getState()` rather than `useSelector` on
 * purpose. These players write a position every few seconds; subscribing would
 * re-render the whole player on each write and fight the seek it just made.
 *
 * Usage, the same on both platforms:
 *
 *   const resume = useResumePosition(episode.id, !isPreviewLocked);
 *   // when metadata arrives:   const at = resume.read(duration); if (at !== null) seek(at);
 *   // on every progress tick:  resume.track(currentTime);
 *   // when the player goes:    resume.flush();
 */
export const useResumePosition = (contentId: number | null | undefined, enabled: boolean = true) => {
  const dispatch = useDispatch();
  /* Shadows the player's own progress state: `flush` runs from an unmount or
     blur closure, where a state value would be whatever it was on mount. */
  const progressRef = useRef(0);
  const lastSavedRef = useRef(0);

  const save = useCallback(
    (seconds: number) => {
      if (!enabled || typeof contentId !== "number") return;
      dispatch(mediaPlayerActions.setPositionFor({ id: contentId, time: Math.floor(seconds) }));
    },
    [dispatch, contentId, enabled],
  );

  /**
   * The second to resume at, or null to start from the beginning. Call it once
   * metadata has loaded, so the end-of-episode rule has a duration to work with.
   */
  const read = useCallback(
    (duration?: number): number | null => {
      if (!enabled || typeof contentId !== "number") return null;

      const stored = (store.getState() as RootState).mediaPlayer.currentTime[contentId];
      const at = resumePositionFor(stored, duration);

      /* Seed both refs so the first progress tick after a resume is measured
         from where playback actually starts, not from zero. */
      if (at !== null) {
        progressRef.current = at;
        lastSavedRef.current = at;
      }

      return at;
    },
    [contentId, enabled],
  );

  /**
   * Feed every progress tick in. Writes at most once per `SAVE_EVERY_SECONDS`:
   * both `timeupdate` and react-native-video's `onProgress` fire about four
   * times a second, and persisting on each would mean a disk write per tick.
   */
  const track = useCallback(
    (seconds: number) => {
      progressRef.current = seconds;
      if (!isWorthSaving(seconds)) return;
      if (Math.abs(seconds - lastSavedRef.current) < SAVE_EVERY_SECONDS) return;
      lastSavedRef.current = seconds;
      save(seconds);
    },
    [save],
  );

  /** Write the exact position now — on unmount, blur, or an explicit close. */
  const flush = useCallback(() => {
    const t = progressRef.current;
    if (isWorthSaving(t)) save(t);
  }, [save]);

  return { read, track, flush };
};
