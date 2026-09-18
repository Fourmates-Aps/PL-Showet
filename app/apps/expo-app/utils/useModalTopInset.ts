import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/**
 * Top inset for a screen presented with `presentation: "modal"`.
 *
 * The two platforms mean different things by that presentation. On iOS it is a
 * sheet whose top edge already sits below the status bar, so the screen needs no
 * inset of its own. On Android the same presentation fills the screen and does
 * sit under the status bar, so it needs the full one.
 *
 * `useSafeAreaInsets()` reports the window's insets either way, so applying it
 * unconditionally pushes iOS content down by the height of the notch for no
 * reason — a gap that shows up as "the modal has a big empty strip at the top"
 * on a notched iPhone and nowhere else.
 *
 * Only for modal-presented screens. A normal (card) screen fills the display on
 * both platforms and should use `insets.top` directly.
 */
export const useModalTopInset = () => {
  const insets = useSafeAreaInsets();

  return Platform.OS === "android" ? insets.top : 0;
};
