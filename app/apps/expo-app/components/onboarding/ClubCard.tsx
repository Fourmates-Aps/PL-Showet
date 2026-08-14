import { Text } from "@/components/text/Text";
import { dimension } from "@/theme/dimension";
import { spacing } from "@/theme/spacing";
import { Club, ClubName } from "@/types/club";
import { LinearGradient } from "expo-linear-gradient";
import { StyleProp, TouchableHighlight, View, ViewStyle } from "react-native";
import { StyleSheet } from "react-native-unistyles";

interface ClubCardProps {
  style?: StyleProp<ViewStyle>;
  club: Club;
  code: ClubName;
  onPress: () => void;
}

const numColumns = 3;

export const ClubCard = ({ style, club, code, onPress }: ClubCardProps) => {
  // Show every club by its brand colours (gradient + code) instead of a crest —
  // several clubs have no real badge asset, so this keeps the picker consistent.
  const gradient = (club.colors.background ?? ["#2D0539", "#1A0028"]) as [string, string, ...string[]];
  const foreground = club.colors.foreground ?? "#F2C94C";

  return (
    <TouchableHighlight activeOpacity={0.9} onPress={onPress} style={[styles.container, style]}>
      <View style={styles.swatch}>
        <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFillObject} />
        <Text variant="display" size={5} style={[styles.code, { color: foreground }]}>
          {code}
        </Text>
      </View>
    </TouchableHighlight>
  );
};

const containerMargin = spacing.page.horizontal;
const gap = spacing.core[50];

const width = (Math.min(dimension.page.width, dimension.page.maxWidth) - containerMargin * 2 - gap * (numColumns - 1)) / numColumns;

const styles = StyleSheet.create((theme) => ({
  container: {
    borderRadius: theme.dimension.borderRadius.large,
    borderCurve: "continuous",
    width,
    overflow: "hidden",
    marginBottom: gap,
  },
  swatch: {
    width: "100%",
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  code: {
    marginBottom: 0,
  },
}));
