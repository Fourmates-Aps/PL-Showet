import { useLocalSearchParams } from "expo-router";

export const extractParam = (param: string | string[]) => (Array.isArray(param) ? param[0] : param);

export const useHashParams = () => {
  const { "#": hash } = useLocalSearchParams<{ "#": string }>();

  if (!hash) {
    return {};
  }

  return hash.split("&").reduce(
    (acc, currentValue) => {
      const [key, value] = currentValue.split("=");
      return { ...acc, [key]: decodeURIComponent(value) };
    },
    {} as Record<string, string>,
  );
};

export const useRouteId = () => {
  const { id: localSearchParamId } = useLocalSearchParams();
  const id = extractParam(localSearchParamId);

  return { id };
};

export const useExtractedLocalSearchParams = () => {
  const localSearchParams = useLocalSearchParams();

  return Object.fromEntries(Object.entries(localSearchParams).map(([key, value]) => [key, extractParam(value)]));
};
