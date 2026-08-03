import { ReactNode, useMemo, useState } from "react";
import { VideoPlayer } from "@/components/landing/VideoPlayer";
import { useMediaPlayer } from "@/components/mediaPlayer/useMediaPlayer";
import { Episode } from "@/types/Content";
import { useIsMember } from "@/utils/useUserProfile";
import { VideoOverlayContext } from "./videoOverlay";

/**
 * Protected-web video overlay. Audio episodes keep the docked MediaPlayer bar;
 * video episodes open the full VideoPlayer above the app. Members stream in full
 * (entitled), so the public preview/paywall is bypassed. Mounted inside
 * MediaPlayerProvider so opening a video first stops any docked audio.
 */
export const VideoOverlayProvider = ({ children }: { children: ReactNode }) => {
  const [episode, setEpisode] = useState<Episode | null>(null);
  const isMember = useIsMember();
  const mediaPlayer = useMediaPlayer();

  const value = useMemo(
    () => ({
      openVideo: (next: Episode) => {
        // Silence the docked audio bar so the two players never play at once.
        mediaPlayer.stop();
        setEpisode(next);
      },
      close: () => setEpisode(null),
    }),
    [mediaPlayer],
  );

  return (
    <VideoOverlayContext.Provider value={value}>
      {children}
      {!!episode && <VideoPlayer episode={episode} entitled={isMember} onClose={() => setEpisode(null)} onSelectEpisode={setEpisode} />}
    </VideoOverlayContext.Provider>
  );
};
