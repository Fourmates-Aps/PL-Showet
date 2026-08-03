import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { router } from 'expo-router';
import { IconArrowRight, IconTrophy } from '@tabler/icons-react-native';

export const CompetitionBar = () => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  return (
    <View style={styles.container}>
      <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
        {/* Left: icon + text */}
        <View style={styles.leftSection}>
          <View style={styles.crownCircle}>
            <IconTrophy size={24} color="#D0AE55" />
          </View>
          <View>
            <Text style={styles.kompLabel}>KONKURRENCE</Text>
            <Text style={styles.kompDesc}>
              {'Hver fredag trækker vi lod\nbland vores betalende medlemmer!'}
            </Text>
          </View>
        </View>

        {/* Mid: prize */}
        {isDesktop && (
          <View style={styles.midSection}>
            <Text style={styles.prizeLabel}>NÆSTE PRÆMIE</Text>
            <Text style={styles.prizeText}>{'2x billetter til\nLiverpool vs. Brighton'}</Text>
          </View>
        )}

        {/* Right: CTA */}
        <View style={[styles.rightSection, isDesktop && styles.rightSectionDesktop]}>
          {!isDesktop && (
            <Text style={styles.prizeMobile}>2x billetter til Liverpool vs. Brighton</Text>
          )}
          <Pressable style={styles.cta} onPress={() => router.push('/auth')}>
            <Text style={styles.ctaText}>TRÆK VINDEREN</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/auth')} style={styles.secondaryLinkRow}>
            <Text style={styles.secondaryLink}>SE PRÆMIER OG TIDLIGERE VINDERE</Text>
            <IconArrowRight size={12} color="rgba(250,249,251,0.35)" />
          </Pressable>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#130019',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
    paddingVertical: 28,
    paddingHorizontal: 24,
  },
  inner: {
    flexDirection: 'column',
    gap: 24,
  },
  innerDesktop: {
    _web: {
      maxWidth: 1280,
      marginHorizontal: 'auto' as any,
      width: '100%',
      paddingHorizontal: 40,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 48,
    },
    flexDirection: 'row',
    alignItems: 'center',
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    flex: 1,
  },
  crownCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: '#D0AE55',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  crownIcon: {
    fontSize: 22,
  },
  kompLabel: {
    fontFamily: 'InterSemiBold',
    fontSize: 9,
    color: '#D0AE55',
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  kompDesc: {
    fontFamily: 'Inter',
    fontSize: 12,
    color: 'rgba(250,249,251,0.45)',
    lineHeight: 19,
  },
  midSection: {
    flex: 1,
    alignItems: 'center',
  },
  prizeLabel: {
    fontFamily: 'InterSemiBold',
    fontSize: 9,
    color: 'rgba(250,249,251,0.3)',
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  prizeText: {
    fontFamily: 'InterSemiBold',
    fontSize: 18,
    color: '#FAF9FB',
    textAlign: 'center',
    lineHeight: 26,
  },
  prizeMobile: {
    fontFamily: 'InterSemiBold',
    fontSize: 14,
    color: '#FAF9FB',
    marginBottom: 8,
  },
  rightSection: {
    flexDirection: 'column',
    gap: 10,
    alignItems: 'flex-start',
  },
  rightSectionDesktop: {
    alignItems: 'flex-end',
  },
  cta: {
    backgroundColor: '#D0AE55',
    borderRadius: 3,
    paddingVertical: 12,
    paddingHorizontal: 22,
  },
  ctaText: {
    fontFamily: 'InterSemiBold',
    fontSize: 11,
    color: '#0D0013',
    letterSpacing: 1,
  },
  secondaryLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  secondaryLink: {
    fontFamily: 'Inter',
    fontSize: 10,
    color: 'rgba(250,249,251,0.35)',
    letterSpacing: 0.5,
  },
});
