import type { Episode } from "@/types/Content";

interface Props {
  episode: Episode;
  entitled: boolean;
  onUpgrade: () => void;
}

/**
 * Native stub. The inline circular podcast player is web-only
 * (PodcastAudioPlayer.web.tsx); native playback uses the bottom-sheet player, so
 * the native episode screen never renders this. Exists for module resolution.
 */
export const PodcastAudioPlayer = (_props: Props) => null;
