import { Content } from "@/components/content/types";
import { ReactVideoPosterSource } from "react-native-video";
import { episodeImage } from "@/utils/muxImage";

export const getPosterSource = (media: Content): ReactVideoPosterSource => {
  const isImageGif = media.image?.includes(".gif");
  /* A gif `image` is skipped as a poster, so fall through to a Mux frame — which for a
     premium row must come from the preview clip, not the public id that gets revoked. */
  const uri = !isImageGif && media?.image ? media.image : episodeImage({ ...media, image: null }, { time: 0, ext: "png" });

  return { uri };
};
