import { Image, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { router } from 'expo-router';
import { useScrollFade } from '@/components/landing/useScrollFade';
import { usePublicNextRound } from '@/api/fixtures';
import { Background } from '@/components/fixtures/Background';
import { Time } from '@/components/fixtures/Time';
import { getWeekdayTitle } from '@/components/fixtures/getWeekdayTitle';
import { resolveClubCode } from '@/types/club';
import { getClub } from '@/utils/getClub';
import { FixturesMatch } from '@/types/Fixtures';
import { antonLineBox } from '@/utils/antonLineBox';

const goToAuth = () => router.push('/auth');

type Matchday = [string, FixturesMatch[]];

// Group matches into matchday sections by calendar day. `matches` already
// arrives ordered by `starts_at`, so the resulting sections are chronological.
const groupByMatchday = (matches: FixturesMatch[]): Matchday[] => {
  const groups: Record<string, FixturesMatch[]> = {};
  const order: string[] = [];

  for (const match of matches) {
    const slot = new Date(match.starts_at).toDateString();
    if (!groups[slot]) {
      groups[slot] = [];
      order.push(slot);
    }
    groups[slot].push(match);
  }

  return order.map((slot) => [slot, groups[slot]]);
};

// One team half of a bar: the real club-gradient `Background` with the big
// Gobold team code coloured by the club's foreground. Unknown codes fall back
// to `Background`'s empty gradient without crashing.
const TeamHalf = ({ code, isHome }: { code: string; isHome: boolean }) => {
  const displayCode = resolveClubCode(code);
  const color = getClub(displayCode).colors.foreground;

  return (
    <Background shortName={displayCode} isHome={isHome}>
      <Text style={[styles.code, { color }]} numberOfLines={1}>
        {displayCode}
      </Text>
    </Background>
  );
};

const MatchBar = ({ match }: { match: FixturesMatch }) => (
  <Pressable style={styles.bar} onPress={goToAuth}>
    <TeamHalf code={match.home} isHome />
    <TeamHalf code={match.away} isHome={false} />
    <Time timestamp={match.starts_at} />
  </Pressable>
);

const SkeletonBar = () => <View style={[styles.bar, styles.skeletonBar]} />;

export const FixturesSection = () => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  const { round, matches, isLoading } = usePublicNextRound();

  const leftRef = useScrollFade({ y: 32 });
  const midRef = useScrollFade({ y: 32, delay: 0.1 });
  const rightRef = useScrollFade({ y: 32, delay: 0.2 });

  // Hide the whole section when there is no live round data (off-season / empty).
  if (!isLoading && matches.length === 0) {
    return null;
  }

  const matchdays = groupByMatchday(matches);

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
          <Pressable style={styles.cta} onPress={goToAuth}>
            <Text style={styles.ctaText}>SPIL FIXTURES</Text>
          </Pressable>
        </View>

        {/* Middle: fixtures card (mini fixtures tab) */}
        <View ref={midRef} style={[styles.midCol, isDesktop && styles.midColDesktop]}>
          <Text style={styles.roundLabel}>{round ? `Runde ${round.number}` : 'NÆSTE RUNDE'}</Text>

          {isLoading ? (
            <View style={styles.matchdayGroup}>
              {[0, 1, 2].map((i) => (
                <SkeletonBar key={`skeleton-${i}`} />
              ))}
            </View>
          ) : (
            matchdays.map(([slot, dayMatches]) => (
              <View key={slot} style={styles.matchdayGroup}>
                <Text style={styles.matchdayTitle}>{getWeekdayTitle(new Date(slot), dayMatches.length)}</Text>
                {dayMatches.map((match) => (
                  <MatchBar key={match.id} match={match} />
                ))}
              </View>
            ))
          )}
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
      alignItems: 'flex-start',
      gap: 48,
    },
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  leftCol: {},
  leftColDesktop: {
    _web: { width: 280, flexShrink: 0, paddingTop: 24 },
  },
  heading: {
    fontFamily: 'Anton',
    fontSize: 26,
    color: '#FAF9FB',
    lineHeight: 34,
    ...antonLineBox(26, 34, 16),
  },
  headingDesktop: {
    fontSize: 32,
    lineHeight: 40,
  },
  sub: {
    fontFamily: 'Inter',
    fontSize: 14,
    color: 'rgba(250,249,251,0.5)',
    lineHeight: 24,
    marginBottom: 32,
    maxWidth: 270,
  },
  cta: {
    backgroundColor: '#D0AE55',
    borderRadius: 3,
    paddingVertical: 13,
    paddingHorizontal: 22,
    alignSelf: 'flex-start',
  },
  ctaText: {
    fontFamily: 'InterSemiBold',
    fontSize: 11,
    color: '#0D0013',
    letterSpacing: 1,
  },
  midCol: {
    flex: 1,
    backgroundColor: '#130019',
    borderRadius: 8,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
  },
  midColDesktop: {
    flex: 1,
  },
  roundLabel: {
    fontFamily: 'InterSemiBold',
    fontSize: 13,
    color: 'rgba(250,249,251,0.6)',
    textAlign: 'center',
    letterSpacing: 0.5,
    marginBottom: 20,
  },
  matchdayGroup: {
    marginBottom: 12,
  },
  matchdayTitle: {
    fontFamily: 'Anton',
    fontSize: 14,
    color: '#FAF9FB',
    textAlign: 'center',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginTop: 8,
    marginBottom: 12,
  },
  bar: {
    flexDirection: 'row',
    height: 50,
    width: '100%',
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: 8,
    position: 'relative',
  },
  code: {
    fontFamily: 'Anton',
    fontSize: 22,
    paddingHorizontal: 16,
    letterSpacing: 0.5,
  },
  skeletonBar: {
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  rightCol: {
    _web: { width: 280, flexShrink: 0, paddingTop: 24 },
    alignItems: 'center',
  },
  appImg: {
    width: 240,
    height: 360,
  },
});
