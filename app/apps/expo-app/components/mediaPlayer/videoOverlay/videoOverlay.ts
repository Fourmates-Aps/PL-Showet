import { createContext, useContext } from "react";
import { Episode } from "@/types/Content";

/** An episode plays as video when it is video-typed or carries a video track. */
export const hasVideo = (e: Pick<Episode, "content_type" | "video_playback_id">) => e.content_type === "Video" || !!e.video_playback_id;

export interface VideoOverlayValue {
  /** Open the full video player for a video episode (web only). */
  openVideo: (episode: Episode) => void;
  close: () => void;
}

/**
 * Routes video episodes to the full VideoPlayer in the protected app. The
 * default is a no-op: native has no video overlay (it uses MediaPlayerProvider),
 * and callers guard on `isWeb` before opening, so no provider is mounted there.
 * The real implementation lives in VideoOverlayProvider.web.tsx.
 */
export const VideoOverlayContext = createContext<VideoOverlayValue>({
  openVideo: () => {},
  close: () => {},
});

export const useVideoOverlay = () => useContext(VideoOverlayContext);
