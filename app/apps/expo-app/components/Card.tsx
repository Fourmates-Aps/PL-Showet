import { card } from "@/theme/dimension/card";
import { ImageProps, ImageSource } from "expo-image";
import { View, ViewStyle } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Gradient } from "./Gradient";
import { Image } from "./Image";
import { Pressable, PressableProps } from "./Pressable";

export interface CardProps extends PressableProps {
  image: ImageSource;
  children?: React.ReactNode;
  width?: number;
  height?: number;
  gradient?: boolean;
  blurhash: string | null;
  priority?: ImageProps["priority"];
  containerStyle?: ViewStyle;
}

export function Card({
  image,
  onPress,
  children,
  containerStyle,
  style,
  height,
  gradient = true,
  blurhash,
  priority = "normal",
  ...props
}: CardProps) {
  const width = containerStyle?.width ?? props.width;
  const placeholder = blurhash ? { blurhash } : undefined;

  return (
    <Pressable scale={0.95} onPress={onPress} style={[styles.pressable, { width, height }]} containerStyle={[styles.container, containerStyle]}>
      <View style={[styles.content, { width, height }, style]}>
        <Image style={StyleSheet.absoluteFill} source={image} placeholder={placeholder} priority={priority} recyclingKey={image.cacheKey} />

        {gradient && <Gradient.Card style={styles.gradient} />}

        {children}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    borderRadius: theme.dimension.borderRadius.large,
    borderCurve: "continuous",
    overflow: "hidden",
    boxShadow: theme.shadow.xlarge,
  },
  pressable: {
    aspectRatio: theme.dimension.aspectRatio.episodeCard,
    maxWidth: card.maxWidth,
  },
  content: {
    backgroundColor: theme.color.background.episode,
    overflow: "hidden",
    aspectRatio: theme.dimension.aspectRatio.episodeCard,
    maxWidth: card.maxWidth,
  },
  gradient: {
    ...StyleSheet.absoluteFillObject,
    top: "25%",
    bottom: -1,
  },
}));
