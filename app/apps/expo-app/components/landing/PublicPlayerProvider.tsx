import { createContext, ReactNode, useContext } from "react";
import { Episode } from "@/types/Content";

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

// Native no-op: native uses its own MediaPlayerProvider; the public web player
// (hls.js + DOM) never bundles here.
export const PublicPlayerProvider = ({ children }: { children: ReactNode }) => <>{children}</>;
