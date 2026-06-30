import { Content } from "@/components/content/types";
import { ReactVideoPosterSource } from "react-native-video";

export const getPosterSource = (media: Content): ReactVideoPosterSource => {
  const isImageGif = media.image?.includes(".gif");
  const uri = !isImageGif && media?.image ? media.image : `https://image.mux.com/${media.playback_id}/thumbnail.png?time=0`;

  return { uri };
};
