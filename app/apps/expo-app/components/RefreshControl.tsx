import { useCallback } from "react";
import { RefreshControlProps as RNRefreshControlProps, RefreshControl as RNRefreshControl } from "react-native";
import throttle from "lodash.throttle";
import { EnforceRequired } from "@/utils/typings";
import { core } from "@/theme/color/core";

const REFRESH_INTERVAL = __DEV__ ? 1000 : 10000; /* 10 seconds, 1 for dev */

interface RefreshControlProps extends EnforceRequired<RNRefreshControlProps, "onRefresh"> {
  interval?: number;
}

export const RefreshControl = ({ onRefresh, interval = REFRESH_INTERVAL, ...props }: RefreshControlProps) => {
  const throttledOnRefresh = useCallback(throttle(onRefresh, interval), [interval, onRefresh]);

  return <RNRefreshControl tintColor={core["purple-100"]} onRefresh={throttledOnRefresh} {...props} />;
};
