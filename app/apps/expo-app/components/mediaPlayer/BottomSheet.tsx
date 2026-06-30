import { useSelector } from "@/redux";
import { mediaPlayerSelectors } from "@/redux/mediaPlayer.slice";
import { dimension } from "@/theme/dimension";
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
      snapPoints={[snapPoint.min - dimension.mediaPlayer.snapPointDifference, snapPoint.min, snapPoint.max]}
      enableDynamicSizing={false}
      animatedPosition={animatedPosition}
      backdropComponent={() => null}
      enableOverDrag={false}
      handleStyle={styles.handle}
      style={styles.container}
      backgroundStyle={styles.background}
      onChange={handleChange}
      enableContentPanningGesture={!!id}
      activeOffsetY={[-1, 1]}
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

const styles = StyleSheet.create((theme) => ({
  container: {
    overflow: "hidden",
    borderRadius: borderRadius.large,
  },
  background: {
    backgroundColor: theme.color.background.mediaPlayer,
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
}));
