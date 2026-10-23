// Builds the Mux Data metadata for a playing episode, shared by the native and
// web players. Returns null when no env key is configured, so instrumentation is
// a no-op until EXPO_PUBLIC_MUX_DATA_ENV_KEY is set (the public, client-side key
// the players use to SEND beacons — distinct from the admin read token).
//
// custom_1 (member|free) is the dimension the admin "Podcast Stats" page groups
// by for member-vs-free listening.

const ENV_KEY = process.env.EXPO_PUBLIC_MUX_DATA_ENV_KEY;

export const muxDataEnabled = !!ENV_KEY;

type PlayingMedia = {
  id: string | number;
  title?: string | null;
  collection?: string | null;
  duration?: number | null; // seconds
  content_type?: string | null; // "Audio" | "Video"
  premium?: boolean | null;
};

export interface MuxDataFields {
  env_key: string;
  player_name: string;
  player_init_time: number;
  viewer_user_id?: string;
  video_id: string;
  video_title?: string;
  video_series?: string;
  video_duration?: number; // ms
  video_content_type?: string;
  custom_1?: string; // member | free
  custom_2?: string; // premium | free
}

export function buildMuxData(opts: {
  media: PlayingMedia | null | undefined;
  isMember: boolean;
  viewerId?: string | null;
  playerName: string;
}): MuxDataFields | null {
  const { media, isMember, viewerId, playerName } = opts;
  if (!ENV_KEY || !media) return null;

  return {
    env_key: ENV_KEY,
    player_name: playerName,
    player_init_time: Date.now(),
    viewer_user_id: viewerId ?? undefined,
    video_id: String(media.id),
    video_title: media.title ?? undefined,
    video_series: media.collection ?? undefined,
    video_duration: media.duration ? media.duration * 1000 : undefined,
    video_content_type: media.content_type ?? undefined,
    custom_1: isMember ? 'member' : 'free',
    custom_2: media.premium ? 'premium' : 'free'
  };
}
