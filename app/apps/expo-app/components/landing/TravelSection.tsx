import { Image, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { router } from 'expo-router';
import { useScrollFade } from '@/components/landing/useScrollFade';

// Partners shown in the strip at the bottom of the section. `logo` points at a
// transparent PNG (light-on-dark) when we have one; otherwise the name renders
// as a text wordmark until the brand asset is added. Each logo carries its own
// width/height (matched to its real crop) rather than a shared box — the source
// files have very different aspect ratios and padding, so a single fixed box
// made some render tiny and others fill it edge-to-edge.
const PARTNERS: { name: string; logo?: string; width?: number; height?: number }[] = [
  { name: 'Power', logo: '/images/app/sponsors/power.png', width: 132, height: 39 },
  { name: 'The Old Irish Pub', logo: '/images/app/sponsors/Shop-designs.png', width: 104, height: 56 },
  { name: 'Travel Sense', logo: '/images/app/sponsors/travelsense.png', width: 152, height: 28 },
  { name: 'Din Hjemmebane', logo: '/images/app/sponsors/dinhjemmebane.png', width: 104, height: 41 },
  // Official Telmore vector wordmark (telmore.dk/telmore-logo.svg), fill baked
  // to the brand pink #F6A5D7. Held a touch smaller so it aligns with the others.
  { name: 'Telmore', logo: '/images/app/sponsors/telmore.svg', width: 186, height: 22 },
];

export const TravelSection = () => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  const contentRef = useScrollFade({ y: 40 });

  return (
    <View style={styles.container}>
      <Image source={{ uri: '/images/app/on-tour.jpg' }} style={styles.bg} resizeMode="cover" />
      <View style={styles.overlay} />

      <View ref={contentRef} style={styles.content}>
        <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
          {/* Left */}
          <View style={[styles.leftCol, isDesktop && styles.leftColDesktop]}>
            <Text style={[styles.heading, isDesktop && styles.headingDesktop]}>
              {'REJSER TIL\nPREMIER LEAGUE'}
            </Text>
            <Text style={styles.sub}>
              Oplev magien live på Englands største stadioner. Som medlem af PL Showet får du op til
              10% rabat på rejser gennem Travel Sense.
            </Text>
            <Pressable style={styles.primaryBtn} onPress={() => router.push('/oplev-rejser')}>
              <Text style={styles.primaryBtnText}>Se rejser</Text>
            </Pressable>
          </View>

          {/* Right: Travel Sense */}
          <View style={[styles.rightCol, isDesktop && styles.rightColDesktop]}>
            <View style={styles.travelSense}>
              <Image
                source={{ uri: '/images/app/sponsors/travelsense.png' }}
                style={styles.travelSenseLogo}
                resizeMode="contain"
              />
              <Text style={styles.travelSenseTag}>PL SHOWETS REJSEPARTNER</Text>
            </View>
          </View>
        </View>

        {/* Partner strip */}
        <View style={styles.partners}>
          <Text style={styles.partnersLabel}>I SAMARBEJDE MED</Text>
          <View style={styles.partnerRow}>
            {PARTNERS.map((p) =>
              p.logo ? (
                <Image
                  key={p.name}
                  source={{ uri: p.logo }}
                  style={[styles.partnerLogo, { width: p.width, height: p.height }]}
                  resizeMode="contain"
                />
              ) : (
                <Text key={p.name} style={styles.partnerName}>
                  {p.name}
                </Text>
              ),
            )}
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
  content: {
    position: 'relative',
    zIndex: 2,
    _web: {
      maxWidth: 1280,
      marginHorizontal: 'auto' as any,
      width: '100%',
      paddingHorizontal: 40,
    },
  },
  inner: {
    flexDirection: 'column',
    gap: 48,
  },
  innerDesktop: {
    _web: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 60,
    },
    flexDirection: 'row',
    alignItems: 'center',
  },
  leftCol: {},
  leftColDesktop: {
    _web: { width: '55%' as any, flexShrink: 0 },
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
    maxWidth: 460,
  },
  primaryBtn: {
    backgroundColor: '#D0AE55',
    borderRadius: 3,
    paddingVertical: 14,
    paddingHorizontal: 28,
    alignSelf: 'flex-start',
  },
  primaryBtnText: {
    fontFamily: 'InterSemiBold',
    fontSize: 13,
    color: '#0D0013',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  rightCol: {
    flex: 1,
  },
  rightColDesktop: {
    alignItems: 'flex-end',
  },
  travelSense: {
    borderWidth: 1,
    borderColor: 'rgba(208,174,85,0.35)',
    borderRadius: 8,
    paddingVertical: 28,
    paddingHorizontal: 40,
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(13,0,19,0.45)',
  },
  travelSenseLogo: {
    width: 210,
    height: 46,
    marginBottom: 4,
  },
  travelSenseTag: {
    fontFamily: 'InterSemiBold',
    fontSize: 10,
    color: '#D0AE55',
    letterSpacing: 2,
  },
  partners: {
    marginTop: 56,
    paddingTop: 32,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    gap: 20,
  },
  partnersLabel: {
    fontFamily: 'InterSemiBold',
    fontSize: 10,
    color: 'rgba(250,249,251,0.4)',
    letterSpacing: 2.5,
  },
  partnerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: 40,
    rowGap: 20,
  },
  partnerName: {
    fontFamily: 'InterSemiBold',
    fontSize: 18,
    color: 'rgba(250,249,251,0.75)',
    letterSpacing: 0.3,
  },
  partnerLogo: {
    // width/height set per-partner inline (see PARTNERS) — the source logos
    // have very different aspect ratios.
  },
});
