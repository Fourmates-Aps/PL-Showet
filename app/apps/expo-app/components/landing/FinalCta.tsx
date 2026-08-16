import { Linking, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { router } from 'expo-router';
import { useScrollFade } from '@/components/landing/useScrollFade';

export const FinalCta = () => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  const innerRef = useScrollFade({ y: 52 });

  return (
    <View style={styles.container}>
      <View ref={innerRef} style={styles.inner}>
        <Text style={styles.eyebrow}>Kom indenfor</Text>
        <Text style={[styles.heading, isDesktop && styles.headingDesktop]}>
          Klar til at{'\n'}være med?
        </Text>
        <View style={[styles.ctaRow, isDesktop && styles.ctaRowDesktop]}>
          <Pressable
            style={styles.primaryButton}
            onPress={() => Linking.openURL('https://apps.apple.com/dk/app/pl-showet/id6736819030')}
          >
            <Text style={styles.primaryButtonText}>Download appen</Text>
          </Pressable>
          <Pressable style={styles.ghostButton} onPress={() => router.push('/priser')}>
            <Text style={styles.ghostButtonText}>Bliv medlem på web</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#0D0013',
    paddingVertical: 120,
    paddingHorizontal: 28,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  inner: {
    _web: { maxWidth: 1100, marginHorizontal: 'auto' as any, width: '100%' },
  },
  eyebrow: {
    fontFamily: 'InterSemiBold',
    fontSize: 10,
    letterSpacing: 4,
    color: '#D0AE55',
    marginBottom: 24,
    textTransform: 'uppercase',
  },
  heading: {
    fontFamily: 'Anton',
    fontSize: 52,
    color: '#FAF9FB',
    lineHeight: 58,
    marginBottom: 48,
  },
  headingDesktop: {
    fontSize: 88,
    lineHeight: 92,
  },
  ctaRow: {
    flexDirection: 'column',
    gap: 12,
    alignSelf: 'flex-start',
  },
  ctaRowDesktop: {
    flexDirection: 'row',
    gap: 16,
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: '#D0AE55',
    borderRadius: 4,
    paddingVertical: 15,
    paddingHorizontal: 32,
    alignItems: 'center',
  },
  primaryButtonText: {
    fontFamily: 'InterSemiBold',
    color: '#130019',
    fontSize: 15,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  ghostButton: {
    paddingVertical: 15,
    paddingHorizontal: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    borderRadius: 4,
  },
  ghostButtonText: {
    fontFamily: 'Inter',
    color: 'rgba(250,249,251,0.6)',
    fontSize: 15,
    textTransform: 'uppercase',
  },
});
