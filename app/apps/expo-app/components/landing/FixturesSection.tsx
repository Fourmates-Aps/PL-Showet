import { Image, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { router } from 'expo-router';
import { useScrollFade } from '@/components/landing/useScrollFade';

const MATCHES = [
  { home: 'Man Utd', away: 'Newcastle', homeColor: '#DA291C', awayColor: '#241F20' },
  { home: 'Arsenal', away: 'Everton', homeColor: '#EF0107', awayColor: '#003399' },
  { home: 'Aston Villa', away: 'Liverpool', homeColor: '#670E36', awayColor: '#C8102E' },
];

const TeamBadge = ({ name, color }: { name: string; color: string }) => (
  <View style={[styles.teamBadge, { backgroundColor: color }]}>
    <Text style={styles.teamInitial}>
      {name
        .split(' ')
        .map((w) => w[0])
        .join('')
        .slice(0, 3)}
    </Text>
  </View>
);

export const FixturesSection = () => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  const leftRef = useScrollFade({ y: 32 });
  const midRef = useScrollFade({ y: 32, delay: 0.1 });
  const rightRef = useScrollFade({ y: 32, delay: 0.2 });

  return (
    <View style={styles.container}>
      <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
        {/* Left: text */}
        <View ref={leftRef} style={[styles.leftCol, isDesktop && styles.leftColDesktop]}>
          <Text style={[styles.heading, isDesktop && styles.headingDesktop]}>
            {'SPIL MED I VORES\nFIXTURES GÆTTESPIL'}
          </Text>
          <Text style={styles.sub}>
            Gæt de rigtige resultater og vind fede præmier. Konkurrer mod andre fans hver uge!
          </Text>
          <Pressable style={styles.cta} onPress={() => router.push('/auth')}>
            <Text style={styles.ctaText}>SPIL FIXTURES</Text>
          </Pressable>
        </View>

        {/* Middle: fixtures */}
        <View ref={midRef} style={[styles.midCol, isDesktop && styles.midColDesktop]}>
          <Text style={styles.roundLabel}>NÆSTE RUNDE</Text>
          {MATCHES.map((m) => (
            <View key={m.home} style={styles.matchRow}>
              <View style={styles.teamSide}>
                <TeamBadge name={m.home} color={m.homeColor} />
                <Text style={styles.teamName}>{m.home}</Text>
              </View>
              <Text style={styles.vs}>–:–</Text>
              <View style={[styles.teamSide, styles.teamSideRight]}>
                <Text style={styles.teamName}>{m.away}</Text>
                <TeamBadge name={m.away} color={m.awayColor} />
              </View>
            </View>
          ))}
          <Pressable style={styles.moreBtn} onPress={() => router.push('/auth')}>
            <Text style={styles.moreBtnText}>Flere kampe ∨</Text>
          </Pressable>
        </View>

        {/* Right: app screenshot */}
        {isDesktop && (
          <View ref={rightRef} style={styles.rightCol}>
            <Image
              source={{ uri: '/images/app/fixtures-1.png' }}
              style={styles.appImg}
              resizeMode="contain"
            />
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#0D0013',
    paddingVertical: 80,
    paddingHorizontal: 24,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  inner: {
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
      gap: 48,
    },
    flexDirection: 'row',
    alignItems: 'center',
  },
  leftCol: {},
  leftColDesktop: {
    _web: { width: 280, flexShrink: 0 },
  },
  heading: {
    fontFamily: 'GoboldBold',
    fontSize: 26,
    color: '#FAF9FB',
    lineHeight: 34,
    marginBottom: 16,
  },
  headingDesktop: {
    fontSize: 32,
    lineHeight: 40,
  },
  sub: {
    fontFamily: 'Lato',
    fontSize: 14,
    color: 'rgba(250,249,251,0.5)',
    lineHeight: 24,
    marginBottom: 32,
    maxWidth: 270,
  },
  cta: {
    backgroundColor: '#DFB50C',
    borderRadius: 3,
    paddingVertical: 13,
    paddingHorizontal: 22,
    alignSelf: 'flex-start',
  },
  ctaText: {
    fontFamily: 'LatoBold',
    fontSize: 11,
    color: '#0D0013',
    letterSpacing: 1,
  },
  midCol: {
    flex: 1,
    backgroundColor: '#130019',
    borderRadius: 4,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
  },
  midColDesktop: {
    flex: 1,
  },
  roundLabel: {
    fontFamily: 'LatoBold',
    fontSize: 9,
    color: 'rgba(250,249,251,0.3)',
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: 18,
  },
  matchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  teamSide: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  teamSideRight: {
    justifyContent: 'flex-end',
  },
  teamBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  teamInitial: {
    fontFamily: 'LatoBold',
    fontSize: 7,
    color: '#FAF9FB',
    letterSpacing: 0.2,
  },
  teamName: {
    fontFamily: 'Lato',
    fontSize: 14,
    color: '#FAF9FB',
  },
  vs: {
    fontFamily: 'LatoBold',
    fontSize: 12,
    color: 'rgba(250,249,251,0.28)',
    marginHorizontal: 14,
  },
  moreBtn: {
    marginTop: 16,
    alignItems: 'center',
    paddingVertical: 8,
  },
  moreBtnText: {
    fontFamily: 'Lato',
    fontSize: 13,
    color: 'rgba(250,249,251,0.35)',
  },
  rightCol: {
    _web: { width: 280, flexShrink: 0 },
    alignItems: 'center',
  },
  appImg: {
    width: 240,
    height: 360,
  },
});
