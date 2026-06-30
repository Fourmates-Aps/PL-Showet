import { Content } from "@/components/content/types";

export const getPlaybackUrl = (media: Content | null, video: boolean) => {
  if (!media) return "";
  
  const playbackId = video && media.video_playback_id ? media.video_playback_id : media.playback_id;

  return `https://stream.mux.com/${playbackId}.m3u8`;
};