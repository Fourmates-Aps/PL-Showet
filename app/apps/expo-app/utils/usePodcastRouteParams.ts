import { useLocalSearchParams } from "expo-router";
import { extractParam } from "./useRouteId";

export const usePodcastRouteParams = () => {
  const params = useLocalSearchParams();
  const season = extractParam(params.season);
  const episode = extractParam(params.episode);

  return { season, episode };
};
