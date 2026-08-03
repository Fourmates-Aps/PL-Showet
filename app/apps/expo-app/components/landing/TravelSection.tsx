import { Image, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { router } from 'expo-router';
import { IconPlane } from '@tabler/icons-react-native';
import { useScrollFade } from '@/components/landing/useScrollFade';

const TEAMS = [
  { abbr: 'LIV', color: '#C8102E', name: 'LIVERPOOL' },
  { abbr: 'MU', color: '#DA291C', name: 'MAN UNITED' },
  { abbr: 'ARS', color: '#EF0107', name: 'ARSENAL' },
  { abbr: 'CHE', color: '#034694', name: 'CHELSEA' },
  { abbr: 'TOT', color: '#132257', name: 'TOTTENHAM' },
  { abbr: 'MCI', color: '#6CABDD', name: 'MAN CITY' },
];

export const TravelSection = () => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  const contentRef = useScrollFade({ y: 40 });

  return (
    <View style={styles.container}>
      <Image source={{ uri: '/images/app/on-tour.jpg' }} style={styles.bg} resizeMode="cover" />
      <View style={styles.overlay} />

      <View ref={contentRef} style={[styles.inner, isDesktop && styles.innerDesktop]}>
        {/* Left */}
        <View style={[styles.leftCol, isDesktop && styles.leftColDesktop]}>
          <Text style={[styles.heading, isDesktop && styles.headingDesktop]}>
            {'REJSER TIL\nPREMIER LEAGUE'}
          </Text>
          <Text style={styles.sub}>
            Oplev magien live på Englands største stadioner. Som medlem af PL Showet får du op til
            10% rabat på rejser gennem Travel Sense.
          </Text>
          <View style={styles.btnRow}>
            <Pressable style={styles.primaryBtn} onPress={() => router.push('/oplev-rejser')}>
              <Text style={styles.primaryBtnText}>SE REJSER</Text>
            </Pressable>
            <Pressable style={styles.ghostBtn} onPress={() => router.push('/oplev-rejser')}>
              <Text style={styles.ghostBtnText}>SÅDAN FÅR DU RABAT</Text>
            </Pressable>
          </View>
        </View>

        {/* Right */}
        <View style={[styles.rightCol, isDesktop && styles.rightColDesktop]}>
          <View style={styles.discountCard}>
            <View style={styles.brandRow}>
              <Text style={styles.discountBrand}>travel sense</Text>
              <IconPlane size={16} color="#FAF9FB" />
            </View>
            <View style={styles.discountBadge}>
              <Text style={styles.discountBadgeText}>OP TIL{'\n'}10% RABAT{'\n'}SOM MEDLEM</Text>
            </View>
          </View>
          <View style={styles.teamRow}>
            {TEAMS.map((t) => (
              <View key={t.abbr} style={[styles.teamCircle, { backgroundColor: t.color }]}>
                <Text style={styles.teamAbbr}>{t.abbr}</Text>
                <Text style={styles.teamName}>{t.name}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    paddingVertical: 80,
    paddingHorizontal: 24,
    overflow: 'hidden',
    minHeight: 400,
  },
  bg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(13,0,19,0.84)',
  },
  inner: {
    position: 'relative',
    zIndex: 2,
    flexDirection: 'column',
    gap: 48,
  },
  innerDesktop: {
    _web: {
      maxWidth: 1280,
      marginHorizontal: 'auto' as any,
      width: '100%',
      paddingHorizontal: 40,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 60,
    },
    flexDirection: 'row',
    alignItems: 'center',
  },
  leftCol: {},
  leftColDesktop: {
    _web: { width: '50%' as any, flexShrink: 0 },
  },
  heading: {
    fontFamily: 'Anton',
    fontSize: 36,
    color: '#FAF9FB',
    lineHeight: 44,
    marginBottom: 20,
  },
  headingDesktop: {
    fontSize: 52,
    lineHeight: 60,
  },
  sub: {
    fontFamily: 'Inter',
    fontSize: 15,
    color: 'rgba(250,249,251,0.55)',
    lineHeight: 26,
    marginBottom: 36,
    maxWidth: 440,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  primaryBtn: {
    backgroundColor: '#D0AE55',
    borderRadius: 3,
    paddingVertical: 13,
    paddingHorizontal: 24,
  },
  primaryBtnText: {
    fontFamily: 'InterSemiBold',
    fontSize: 12,
    color: '#0D0013',
    letterSpacing: 1,
  },
  ghostBtn: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    borderRadius: 3,
    paddingVertical: 13,
    paddingHorizontal: 24,
  },
  ghostBtnText: {
    fontFamily: 'InterSemiBold',
    fontSize: 12,
    color: 'rgba(250,249,251,0.6)',
    letterSpacing: 0.5,
  },
  rightCol: {
    flex: 1,
    gap: 28,
  },
  rightColDesktop: {
    alignItems: 'flex-end',
  },
  discountCard: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    borderRadius: 4,
    padding: 20,
    alignItems: 'flex-end',
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(13,0,19,0.5)',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  discountBrand: {
    fontFamily: 'InterSemiBold',
    fontSize: 16,
    color: '#FAF9FB',
    letterSpacing: 0.5,
  },
  discountBadge: {
    backgroundColor: '#D0AE55',
    borderRadius: 3,
    paddingVertical: 8,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  discountBadgeText: {
    fontFamily: 'InterSemiBold',
    fontSize: 11,
    color: '#0D0013',
    textAlign: 'center',
    lineHeight: 18,
    letterSpacing: 0.5,
  },
  teamRow: {
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'wrap',
  },
  teamCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
  },
  teamAbbr: {
    fontFamily: 'InterSemiBold',
    fontSize: 10,
    color: '#FAF9FB',
    letterSpacing: 0.3,
  },
  teamName: {
    fontFamily: 'Inter',
    fontSize: 5,
    color: 'rgba(255,255,255,0.5)',
    letterSpacing: 0.2,
  },
});
