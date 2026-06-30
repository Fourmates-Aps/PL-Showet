import { dimension } from "@/theme/dimension";
import { spacing } from "@/theme/spacing";
import { Club } from "@/types/club";
import { StyleProp, TouchableHighlight, ViewStyle } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Image } from "../Image";

interface ClubCardProps {
  style?: StyleProp<ViewStyle>;
  club: Club;
  onPress: () => void;
}

const numColumns = 3;

export const ClubCard = ({ style, club, onPress }: ClubCardProps) => {
  return (
    <TouchableHighlight activeOpacity={0.9} onPress={onPress} style={[styles.container, style]}>
      <Image source={club.logo} style={styles.image} resizeMode="contain" />
    </TouchableHighlight>
  );
};

const containerMargin = spacing.page.horizontal;
const gap = spacing.core[50];

const width = (Math.min(dimension.page.width, dimension.page.maxWidth) - containerMargin * 2 - gap * (numColumns - 1)) / numColumns;

const styles = StyleSheet.create((theme) => ({
  container: {
    backgroundColor: theme.color.background.elevated,
    borderRadius: theme.dimension.borderRadius.large,
    borderCurve: "continuous",
    width,
    alignItems: "center",
    marginBottom: gap,
  },
  image: {
    width: width * 0.6,
    height: width * 0.6,
    marginVertical: theme.spacing.card.padding,
  },
  nameContainer: {
    height: theme.dimension.core[300],
    paddingHorizontal: theme.spacing.card.padding,
    alignItems: "center",
    justifyContent: "center",
  },
  name: {
    textAlign: "center",
  },
}));
