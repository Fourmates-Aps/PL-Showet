import { useOnAppStateActiveEffect } from "./useAppState";
import { useFocusEffect as useExpoRouterFocusEffect } from "expo-router";

/**
 * A hook that combines useOnAppStateActiveEffect and useFocusEffect
 * 
 * The passed callback should be wrapped in a `React.useCallback` to avoid running the effect too often.
 * @param callback - The callback to run when the component is focused
 */
export const useFocusEffect = (callback: () => void) => {
  useOnAppStateActiveEffect(callback);
  useExpoRouterFocusEffect(callback);
};