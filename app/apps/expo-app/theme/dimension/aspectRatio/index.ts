import { core } from "./core";

export const aspectRatio = {
  video: core.horizontalVideo,
  timelineVideo: core.verticalVideo,
  image: core.image,
  episodeCard: core.verticalCard,
  episodeScreenImage: core.square,
} as const;
