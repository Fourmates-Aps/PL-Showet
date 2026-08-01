import { Image, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { router } from 'expo-router';
import { useScrollFade } from '@/components/landing/useScrollFade';

export interface FeatureRowProps {
  imageUri: string;
  label: string;
  headline: string;
  body: string;
  ctaText: string;
  reverse?: boolean;
  dark?: boolean;
}

const FeatureImage = ({ imageUri }: { imageUri: string }) => (
  <View style={img.wrapper}>
    <Image source={{ uri: imageUri }} style={img.image} resizeMode="cover" />
  </View>
);

const img = StyleSheet.create({
  wrapper: {
    borderRadius: 2,
    overflow: 'hidden',
    width: '100%',
    aspectRatio: 4 / 3,
    _web: {
      aspectRatio: 3 / 4,
      maxWidth: 420,
      alignSelf: 'center',
    },
  },
  image: {
    width: '100%',
    height: '100%',
  },
});

export const FeatureRow = ({ imageUri, label, headline, body, ctaText, reverse, dark }: FeatureRowProps) => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  const imageRef = useScrollFade({ y: 36 });
  const textRef = useScrollFade({ y: 36, delay: 0.15 });

  const imageBlock = (
    <View ref={imageRef} style={[styles.imageBlock, isDesktop && styles.imageBlockDesktop]}>
      <FeatureImage imageUri={imageUri} />
    </View>
  );

  const textBlock = (
    <View ref={textRef} style={[styles.textBlock, isDesktop && styles.textBlockDesktop]}>
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.headline, isDesktop && styles.headlineDesktop]}>{headline}</Text>
      <Text style={styles.body}>{body}</Text>
      <Pressable onPress={() => router.push('/auth')} style={styles.ctaWrap}>
        <Text style={styles.cta}>{ctaText}</Text>
        <View style={styles.ctaLine} />
      </Pressable>
    </View>
  );

  return (
    <View style={[styles.outer, dark && styles.outerDark]}>
      <View
        style={[
          styles.container,
          isDesktop && styles.containerDesktop,
          isDesktop && reverse && styles.containerReverse,
        ]}
      >
        {imageBlock}
        {textBlock}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  outer: {
    backgroundColor: '#130019',
    paddingVertical: 100,
    paddingHorizontal: 28,
  },
  outerDark: {
    backgroundColor: '#0D0013',
  },
  container: {
    flexDirection: 'column',
    gap: 48,
  },
  containerDesktop: {
    flexDirection: 'row',
    gap: 96,
    alignItems: 'center',
    _web: { maxWidth: 1100, marginHorizontal: 'auto' as any, width: '100%' },
  },
  containerReverse: {
    flexDirection: 'row-reverse',
  },
  imageBlock: {
    width: '100%',
  },
  imageBlockDesktop: {
    flex: 1,
  },
  textBlock: {
    justifyContent: 'center',
  },
  textBlockDesktop: {
    flex: 1,
  },
  label: {
    fontFamily: 'InterSemiBold',
    fontSize: 10,
    letterSpacing: 3,
    color: '#DFB50C',
    marginBottom: 20,
    textTransform: 'uppercase',
  },
  headline: {
    fontFamily: 'Anton',
    fontSize: 30,
    color: '#FAF9FB',
    marginBottom: 20,
    lineHeight: 36,
  },
  headlineDesktop: {
    fontSize: 46,
    lineHeight: 52,
  },
  body: {
    fontFamily: 'Inter',
    fontSize: 16,
    color: 'rgba(250,249,251,0.5)',
    lineHeight: 28,
    marginBottom: 32,
    maxWidth: 400,
  },
  ctaWrap: {
    alignSelf: 'flex-start',
    gap: 6,
  },
  cta: {
    fontFamily: 'InterSemiBold',
    fontSize: 14,
    color: '#FAF9FB',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  ctaLine: {
    height: 1,
    backgroundColor: '#DFB50C',
    width: '100%',
  },
});
