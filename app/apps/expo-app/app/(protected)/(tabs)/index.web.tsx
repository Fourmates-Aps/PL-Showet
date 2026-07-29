import { useContent } from '@/api/content';
import { useMediaPlayer } from '@/components/mediaPlayer/useMediaPlayer';
import { Collection, Episode, TimelineContent } from '@/types/Content';
import { formatTime } from '@/utils/formatTime';
import { Image, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

// ── Type helpers ──────────────────────────────────────────
const isEpisode = (item: TimelineContent): item is Episode =>
  'playback_id' in item && !('episodes' in item);

const isCollection = (item: TimelineContent): item is Collection =>
  'episodes' in item;

const getThumbnail = (item: Episode | Collection): string => {
  if (isCollection(item)) {
    const ep = item.episodes[0];
    if (!ep) return '';
    return (ep.image ?? `https://image.mux.com/${ep.playback_id}/thumbnail.png?time=0`) as string;
  }
  return (item.image ?? `https://image.mux.com/${item.playback_id}/thumbnail.png?time=0`) as string;
};

const getTitle = (item: Episode | Collection): string =>
  isCollection(item) ? (item.data.name ?? '') : (item.title ?? '');

const getDescription = (item: Episode | Collection): string =>
  isCollection(item) ? (item.data.description ?? '') : (item.description ?? '');

const getFormattedDuration = (item: Episode | Collection): string | null => {
  if (isCollection(item)) return null;
  return formatTime(item.duration);
};

const getIsPremium = (item: Episode | Collection): boolean =>
  isCollection(item) ? item.episodes.some((e) => e.premium) : item.premium;

// ── Component ─────────────────────────────────────────────
export default function HomeFeed() {
  const { data: rawItems = [], isLoading } = useContent();
  const mediaPlayer = useMediaPlayer();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  const contentItems = rawItems.filter(
    (item) => isEpisode(item) || isCollection(item),
  ) as (Episode | Collection)[];

  const [hero, ...rest] = contentItems;

  const handlePlay = (item: Episode | Collection) => {
    if (isEpisode(item)) {
      mediaPlayer.load(item);
    } else if (item.episodes[0]) {
      mediaPlayer.load(item.episodes[0]);
    }
  };

  if (isLoading || !hero) return <View style={styles.page} />;

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
      {/* Hero */}
      <View style={[styles.heroWrap, isDesktop && styles.heroWrapDesktop]}>
        <Image
          source={{ uri: getThumbnail(hero) }}
          style={styles.heroBg}
          resizeMode="cover"
        />
        <View style={styles.heroOverlay} />
        <View style={[styles.heroContent, isDesktop && styles.heroContentDesktop]}>
          <Text style={styles.heroLabel}>NYESTE AFSNIT</Text>
          <Text
            style={[styles.heroTitle, isDesktop && styles.heroTitleDesktop]}
            numberOfLines={3}
          >
            {getTitle(hero)}
          </Text>
          {!!getDescription(hero) && (
            <Text style={styles.heroDesc} numberOfLines={2}>
              {getDescription(hero)}
            </Text>
          )}
          <Pressable style={styles.playBtn} onPress={() => handlePlay(hero)}>
            <View style={styles.playCircle}>
              <Text style={styles.playArrow}>▶</Text>
            </View>
            {!!getFormattedDuration(hero) && (
              <Text style={styles.playDuration}>{getFormattedDuration(hero)}</Text>
            )}
          </Pressable>
        </View>
      </View>

      {/* Grid */}
      <View style={[styles.gridWrap, isDesktop && styles.gridWrapDesktop]}>
        <View style={[styles.grid, isDesktop && styles.gridDesktop]}>
          {rest.map((item) => {
            const key = isEpisode(item) ? `ep-${item.id}` : `col-${item.data.id}`;
            const thumb = getThumbnail(item);
            const dur = getFormattedDuration(item);
            const premium = getIsPremium(item);
            return (
              <Pressable
                key={key}
                style={styles.card}
                onPress={() => handlePlay(item)}
              >
                <View style={styles.cardImageWrap}>
                  {!!thumb && (
                    <Image
                      source={{ uri: thumb }}
                      style={styles.cardImage}
                      resizeMode="cover"
                    />
                  )}
                  {premium && (
                    <View style={styles.premiumBadge}>
                      <Text style={styles.premiumBadgeText}>PREMIUM</Text>
                    </View>
                  )}
                  {!!dur && (
                    <View style={styles.durationBadge}>
                      <Text style={styles.durationBadgeText}>{dur}</Text>
                    </View>
                  )}
                </View>
                <View style={styles.cardBody}>
                  <Text style={styles.cardTitle} numberOfLines={2}>
                    {getTitle(item)}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
}

// ── Styles ────────────────────────────────────────────────
const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#0D0013',
  },
  pageContent: {
    flexGrow: 1,
    paddingBottom: 60,
  },

  // Hero
  heroWrap: {
    position: 'relative',
    height: 280,
    overflow: 'hidden',
    backgroundColor: '#130019',
  },
  heroWrapDesktop: {
    height: 380,
  },
  heroBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  heroOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    _web: {
      background:
        'linear-gradient(to right, rgba(13,0,19,0.95) 0%, rgba(13,0,19,0.6) 55%, rgba(13,0,19,0.2) 100%)' as any,
    },
    backgroundColor: 'rgba(13,0,19,0.6)',
  },
  heroContent: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    justifyContent: 'center',
    padding: 24,
  },
  heroContentDesktop: {
    _web: { maxWidth: '52%' as any, paddingLeft: 48, paddingRight: 0 },
  },
  heroLabel: {
    fontFamily: 'LatoBold',
    fontSize: 9,
    color: '#DFB50C',
    letterSpacing: 2,
    marginBottom: 12,
  },
  heroTitle: {
    fontFamily: 'GoboldBold',
    fontSize: 24,
    color: '#FAF9FB',
    lineHeight: 30,
    marginBottom: 12,
  },
  heroTitleDesktop: {
    fontSize: 36,
    lineHeight: 44,
  },
  heroDesc: {
    fontFamily: 'Lato',
    fontSize: 13,
    color: 'rgba(250,249,251,0.55)',
    lineHeight: 22,
    marginBottom: 20,
    _web: { maxWidth: 420 as any },
  },
  playBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    alignSelf: 'flex-start',
  },
  playCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#DFB50C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playArrow: {
    fontSize: 16,
    color: '#0D0013',
    marginLeft: 3,
  },
  playDuration: {
    fontFamily: 'LatoBold',
    fontSize: 13,
    color: 'rgba(250,249,251,0.7)',
  },

  // Grid
  gridWrap: {
    paddingVertical: 32,
    paddingHorizontal: 20,
  },
  gridWrapDesktop: {
    _web: {
      maxWidth: 1200,
      marginHorizontal: 'auto' as any,
      width: '100%',
      paddingHorizontal: 40,
    },
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  gridDesktop: {
    _web: {
      display: 'grid' as any,
      gridTemplateColumns: 'repeat(3, 1fr)' as any,
      gap: 20,
    },
  },
  card: {
    backgroundColor: '#130019',
    borderRadius: 6,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    _web: { cursor: 'pointer' as any },
  },
  cardImageWrap: {
    position: 'relative',
    _web: { aspectRatio: '16/9' as any, overflow: 'hidden' as any },
    height: 120,
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  premiumBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(45,5,57,0.9)',
    borderRadius: 3,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  premiumBadgeText: {
    fontFamily: 'LatoBold',
    fontSize: 8,
    color: '#DFB50C',
    letterSpacing: 1,
  },
  durationBadge: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    backgroundColor: 'rgba(13,0,19,0.75)',
    borderRadius: 3,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  durationBadgeText: {
    fontFamily: 'LatoBold',
    fontSize: 9,
    color: 'rgba(250,249,251,0.8)',
  },
  cardBody: {
    padding: 12,
  },
  cardTitle: {
    fontFamily: 'LatoBold',
    fontSize: 13,
    color: '#FAF9FB',
    lineHeight: 20,
  },
});
