import { useSelector } from "@/redux";
import { mediaPlayerSelectors } from "@/redux/mediaPlayer.slice";
import { borderRadius } from "@/theme/dimension/borderRadius";
import BottomSheet, { BottomSheetProps, BottomSheetView } from "@gorhom/bottom-sheet";
import { StyleSheet } from "react-native-unistyles";
import { MediaPlayer } from "./MediaPlayer";
import { snapPoint } from "./constants";
import { useMediaPlayer } from "./useMediaPlayer";

interface MediaPlayerBottomSheetProps extends Omit<BottomSheetProps, "children"> {
  // style?: StyleProp<ViewStyle>;
}

export const MediaPlayerBottomSheet = ({ animatedPosition, onChange, ...props }: MediaPlayerBottomSheetProps) => {
  const mediaPlayer = useMediaPlayer();
  const id = useSelector(mediaPlayerSelectors.selectCurrentlyPlayingId);

  const handleChange: BottomSheetProps["onChange"] = (index, ...args) => {
    onChange?.(index, ...args);
    mediaPlayer.onChangeIndex(index);
  };

  return (
    <BottomSheet
      ref={mediaPlayer.bottomSheetRef}
      snapPoints={[snapPoint.dock, snapPoint.max]}
      /* Open expanded. The sheet is mounted only once media exists (see
         `hasDock` in the tab layout), so it appears exactly when someone taps an
         episode — and it used to mount at the dock and then race `load()`'s
         `expand()`, which is why that first tap only produced the bar. `media`
         is blacklisted from redux-persist, so this can never greet someone with
         a full-screen player at launch. */
      index={1}
      enableDynamicSizing={false}
      animatedPosition={animatedPosition}
      backdropComponent={() => null}
      enableOverDrag={false}
      handleStyle={styles.handle}
      style={styles.container}
      backgroundStyle={styles.background}
      onChange={handleChange}
      enableContentPanningGesture={!!id}
      /* A 1px threshold made the pan gesture claim almost every tap: real taps
         drift a pixel or two, so the dock's play/pause button fired only on a
         perfectly still press and read as dead. 10px is the usual slop — far
         below a deliberate drag, far above a tap's wobble. Tapping the dock row
         still "worked" before only because a stolen touch there drags the sheet
         open, which looks like success; the button had no such fallback. */
      activeOffsetY={[-10, 10]}
      failOffsetX={[-5, 5]}
      // handleIndicatorStyle={{ backgroundColor: foreground.light.onTertiary, opacity: 0.5 }}
      {...props}
    >
      <BottomSheetView style={styles.content}>
        <MediaPlayer animatedPosition={animatedPosition} />
      </BottomSheetView>
    </BottomSheet>
  );
};

MediaPlayerBottomSheet.displayName = "MediaPlayerBottomSheet";

const styles = StyleSheet.create({
  container: {
    overflow: "hidden",
    borderRadius: borderRadius.large,
  },
  /* The player's ground, matching `PlayerBackdrop` and MediaPlayer's DARK.
     It was #0E0A16 — the app's ground, one shade off the player's — which
     showed wherever the backdrop did not reach. */
  background: {
    backgroundColor: "#0D0013",
  },
  content: {
    flexDirection: "column",
    flexGrow: 1,
    height: snapPoint.max,
  },
  handle: {
    display: "none",
  },
  image: {
    // width: "100%",
    // height: "100%",
    // position: "absolute",
    // top: 0,
    // left: 0,
    // right: 0,
    // bottom: 0,
    // resizeMode: "cover",
  },
});
