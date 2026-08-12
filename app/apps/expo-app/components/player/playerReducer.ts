import type { Episode } from "@/types/Content";

export type Format = "audio" | "video";
export type View = "hidden" | "mini" | "full";

export interface PlayerState {
  queue: Episode[];
  index: number; // -1 = nothing loaded
  format: Format;
  isPlaying: boolean;
  view: View;
  speed: number;
  volume: number;
  muted: boolean;
}

export type PlayerAction =
  | { type: "LOAD"; queue: Episode[]; index: number; format: Format; autoPlay?: boolean }
  | { type: "SET_PLAYING"; playing: boolean }
  | { type: "NEXT" }
  | { type: "PREV" }
  | { type: "SET_FORMAT"; format: Format }
  | { type: "SET_SPEED"; speed: number }
  | { type: "SET_VOLUME"; volume: number }
  | { type: "TOGGLE_MUTE" }
  | { type: "EXPAND" }
  | { type: "COLLAPSE" }
  | { type: "STOP" };

export const initialPlayerState: PlayerState = {
  queue: [],
  index: -1,
  format: "audio",
  isPlaying: false,
  view: "hidden",
  speed: 1,
  volume: 1,
  muted: false,
};

export const currentEpisode = (s: PlayerState): Episode | null => (s.index >= 0 ? (s.queue[s.index] ?? null) : null);

export const playerReducer = (s: PlayerState, a: PlayerAction): PlayerState => {
  switch (a.type) {
    case "LOAD":
      return { ...s, queue: a.queue, index: a.index, format: a.format, isPlaying: a.autoPlay ?? true, view: s.view === "full" ? "full" : "mini" };
    case "SET_PLAYING":
      return { ...s, isPlaying: a.playing };
    case "NEXT": {
      const next = s.index + 1;
      if (next >= s.queue.length) return { ...initialPlayerState, speed: s.speed, volume: s.volume, muted: s.muted };
      return { ...s, index: next, isPlaying: true };
    }
    case "PREV":
      return { ...s, index: Math.max(0, s.index - 1), isPlaying: true };
    case "SET_FORMAT":
      return { ...s, format: a.format };
    case "SET_SPEED":
      return { ...s, speed: a.speed };
    case "SET_VOLUME":
      return { ...s, volume: a.volume, muted: a.volume === 0 ? s.muted : false };
    case "TOGGLE_MUTE":
      return { ...s, muted: !s.muted };
    case "EXPAND":
      return s.index >= 0 ? { ...s, view: "full" } : s;
    case "COLLAPSE":
      return s.index >= 0 ? { ...s, view: "mini" } : s;
    case "STOP":
      return { ...initialPlayerState, speed: s.speed, volume: s.volume, muted: s.muted };
    default:
      return s;
  }
};
