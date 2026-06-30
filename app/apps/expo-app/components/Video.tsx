import { View, ViewStyle, StyleProp } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import RNVideo, { ReactVideoProps as RNVideoProps } from "react-native-video";

interface VideoProps extends RNVideoProps {
  style?: StyleProp<ViewStyle>;
  playbackId: string;
}

export const Video = ({ style, playbackId, ...props }: VideoProps) => {
  const url = `https://stream.mux.com/${playbackId}.m3u8`;

  return (
    <View style={[styles.container, style]}>
      <RNVideo source={{ uri: url }} style={styles.player} controls {...props} />
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  container: {
    // marginHorizontal: theme.spacing.page.paddingHorizontal,
  },
  player: {
    width: "100%",
    aspectRatio: theme.dimension.aspectRatio.timelineVideo,
    marginTop: theme.spacing.core[200],
  },
}));
