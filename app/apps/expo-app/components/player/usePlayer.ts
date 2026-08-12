import { createContext, useContext } from "react";
import type { Episode } from "@/types/Content";
import type { Format, View } from "./playerReducer";

export interface LoadOptions {
  queue?: Episode[];
  index?: number;
  format?: Format;
  autoPlay?: boolean;
}

export interface PlayerApi {
  // structural state
  current: Episode | null;
  format: Format;
  view: View;
  isPlaying: boolean;
  isLoading: boolean;
  // continuous playback
  hasNext: boolean;
  hasPrev: boolean;
  // time (element-driven)
  position: number;
  duration: number;
  buffered: number;
  seekMax: number; // duration, or preview length when previewing
  previewEnded: boolean;
  // prefs
  speed: number;
  volume: number;
  muted: boolean;
  // casting
  castAvailable: boolean;
  isCasting: boolean;
  airplayAvailable: boolean;
  // actions
  load: (episode: Episode, options?: LoadOptions) => void;
  toggle: () => void;
  play: () => void;
  pause: () => void;
  seek: (t: number) => void;
  skip: (delta: number) => void;
  next: () => void;
  prev: () => void;
  setSpeed: (s: number) => void;
  cycleSpeed: () => void;
  setVolume: (v: number) => void;
  toggleMute: () => void;
  expand: () => void;
  collapse: () => void;
  stop: () => void;
  startCast: () => void;
  showAirPlay: () => void;
  onUpgrade: () => void;
}

export const PlayerContext = createContext<PlayerApi | null>(null);

export const usePlayer = (): PlayerApi => {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer must be used within PlayerProvider");
  return ctx;
};
