import { Text } from "@/components/text/Text";
import { Promotion } from "@/types/Content";
import { RelativePathString, router } from "expo-router";
import { Linking, Pressable, StyleProp, View, ViewStyle } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Gradient } from "../Gradient";
import { MembersIcon } from "../MembersIcon";
import { track } from "@/tracking";
import { ImageProps } from "expo-image";
import { Image } from "../Image";

interface PromoProps extends Pick<ImageProps, "priority"> {
  data: Promotion;
  style?: StyleProp<ViewStyle>;
}

export const Promo = ({ style, data, priority }: PromoProps) => {
  const { title, description, image, href } = data;

  const handlePress = () => {
    const ifIsUrl = href.startsWith("https://");

    track("PROMO_PRESS", {
      href,
      title,
      description,
      image,
    });

    if (ifIsUrl) {
      Linking.openURL(href);
    } else {
      if (href === "/member") {
        track("SUBSCRIPTION_PAYWALL_VIEW", {
          source: "promo",
        });
      }

      router.push(href as RelativePathString);
    }
  };

  return (
    <Pressable style={[styles.container, style]} onPress={handlePress}>
      <Image source={{ uri: image }} style={styles.image} priority={priority} />
      <Gradient.Promotion style={styles.gradient} />
      <View style={styles.content}>
        <Text variant="bold" style={styles.text} size={5}>
          {title}
        </Text>
        <Text style={styles.text} size={4}>
          {description}
        </Text>
      </View>
      <View style={styles.membersIconContainer}>
        <MembersIcon />
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create((theme) => ({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.core[200],
    overflow: "hidden",
    boxShadow: theme.shadow.xlarge,
  },
  image: {
    width: "100%",
    aspectRatio: 16 / 9,
  },
  gradient: {
    ...StyleSheet.absoluteFillObject,
  },
  content: {
    position: "absolute",
    bottom: theme.spacing.card.padding,
    left: theme.spacing.page.horizontal + theme.spacing.card.padding,
    right: theme.spacing.page.horizontal + theme.spacing.card.padding,
  },
  text: {
    marginBottom: theme.spacing.core[50],
  },
  heading: {
    marginHorizontal: theme.spacing.page.horizontal + theme.spacing.section.paddingHorizontal,
  },
  membersIconContainer: {
    position: "absolute",
    top: theme.spacing.card.padding,
    left: 0,
    right: theme.spacing.page.horizontal + theme.spacing.card.padding,
    justifyContent: "flex-end",
    alignItems: "flex-end",
  },
}));
