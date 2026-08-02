import { createContext, ReactNode, useContext, useMemo, useState } from "react";
import { Episode } from "@/types/Content";
import { PodcastPlayer } from "@/components/landing/PodcastPlayer";
import { VideoPlayer } from "@/components/landing/VideoPlayer";

/** An episode plays as video when it is video-typed or carries a video track. */
const hasVideo = (e: Episode) => e.content_type === "Video" || !!e.video_playback_id;

interface PublicPlayerContextValue {
  playing: Episode | null;
  playEpisode: (episode: Episode) => void;
  close: () => void;
}

const PublicPlayerContext = createContext<PublicPlayerContextValue>({
  playing: null,
  playEpisode: () => {},
  close: () => {},
});

export const usePublicPlayer = () => useContext(PublicPlayerContext);

/**
 * Site-wide public podcast player. Holds the currently-playing episode above the
 * router so playback persists across navigation, and renders a single docked
 * `PodcastPlayer` (fixed to the viewport). Web-only — the native counterpart is a
 * no-op passthrough (native has its own MediaPlayerProvider).
 */
export const PublicPlayerProvider = ({ children }: { children: ReactNode }) => {
  const [playing, setPlaying] = useState<Episode | null>(null);

  const value = useMemo(() => ({ playing, playEpisode: setPlaying, close: () => setPlaying(null) }), [playing]);

  return (
    <PublicPlayerContext.Provider value={value}>
      {children}
      {!!playing &&
        (hasVideo(playing) ? (
          <VideoPlayer episode={playing} onClose={() => setPlaying(null)} onSelectEpisode={setPlaying} />
        ) : (
          <PodcastPlayer episode={playing} onClose={() => setPlaying(null)} />
        ))}
    </PublicPlayerContext.Provider>
  );
};
