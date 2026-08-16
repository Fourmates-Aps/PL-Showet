import { Image, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { router } from 'expo-router';
import { useScrollFade } from '@/components/landing/useScrollFade';

type Episode = {
  id: number;
  title: string;
  thumbnail: string;
  episode: number | null;
  season: number | null;
  duration: number;
};

const DUMMY_EPISODES: Episode[] = [
  {
    id: 1,
    title: 'Arsenal tilbage i topform — hvad sker der med City?',
    thumbnail: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=640&q=80',
    episode: 28,
    season: 5,
    duration: 3847,
  },
  {
    id: 2,
    title: 'Liverpool dominerer midtbanen — Salah på rekordkurs',
    thumbnail: 'https://images.unsplash.com/photo-1551958219-acbc85f1af30?w=640&q=80',
    episode: 27,
    season: 5,
    duration: 4212,
  },
  {
    id: 3,
    title: 'Chelsea-krisen: ny manager, gamle problemer',
    thumbnail: 'https://images.unsplash.com/photo-1529900748604-07564a03e7a6?w=640&q=80',
    episode: 26,
    season: 5,
    duration: 3521,
  },
  {
    id: 4,
    title: 'Spurs og Villa kæmper om top-4 — vores analyse',
    thumbnail: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=640&q=80',
    episode: 25,
    season: 5,
    duration: 3990,
  },
];

const fmt = (secs: number) => {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
};

const EpisodeCard = ({ item }: { item: Episode }) => (
  <Pressable style={styles.card} onPress={() => router.push('/auth')}>
    <View style={styles.thumbnailWrap}>
      <Image
        source={{ uri: item.thumbnail }}
        style={styles.thumbnail}
        resizeMode="cover"
      />
      <View style={styles.thumbnailOverlay} />
      <View style={styles.playBadge}>
        <Text style={styles.playIcon}>▶</Text>
      </View>
    </View>
    <View style={styles.cardBody}>
      <Text style={styles.episodeMeta}>
        {item.season != null ? `Sæson ${item.season}` : ''}
        {item.episode != null ? `  ·  Ep. ${item.episode}` : ''}
        {`  ·  ${fmt(item.duration)}`}
      </Text>
      <Text style={styles.cardTitle} numberOfLines={2}>
        {item.title}
      </Text>
    </View>
  </Pressable>
);

export const PodcastTeaser = () => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;
  const episodes = isDesktop ? DUMMY_EPISODES : DUMMY_EPISODES.slice(0, 3);

  const headerRef = useScrollFade({ y: 28 });
  const gridRef = useScrollFade({ y: 40, delay: 0.1 });
  const bannerRef = useScrollFade({ y: 24, delay: 0.2 });

  return (
    <View style={styles.container}>
      <View style={styles.inner}>
        {/* Header */}
        <View ref={headerRef} style={[styles.headerRow, isDesktop && styles.headerRowDesktop]}>
          <View>
            <Text style={styles.sectionLabel}>Podcast</Text>
            <Text style={[styles.heading, isDesktop && styles.headingDesktop]}>
              Seneste episoder
            </Text>
          </View>
          <Pressable onPress={() => router.push('/auth')} style={styles.headerCta}>
            <Text style={styles.headerCtaText}>Log ind for at lytte</Text>
            <View style={styles.headerCtaLine} />
          </Pressable>
        </View>

        {/* Episode grid */}
        <View ref={gridRef} style={[styles.grid, isDesktop && styles.gridDesktop]}>
          {episodes.map((ep) => (
            <EpisodeCard key={ep.id} item={ep} />
          ))}
        </View>

        {/* Membership banner */}
        <Pressable ref={bannerRef} style={styles.ctaBanner} onPress={() => router.push('/priser')}>
          <Text style={styles.ctaBannerLabel}>Memberskab</Text>
          <Text style={styles.ctaBannerText}>
            Få adgang til alle episoder + tipkonkurrence + præmier
          </Text>
          <View style={styles.ctaBannerButton}>
            <Text style={styles.ctaBannerButtonText}>Bliv medlem</Text>
          </View>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#0D0013',
    paddingVertical: 100,
    paddingHorizontal: 28,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  inner: {
    _web: { maxWidth: 1100, marginHorizontal: 'auto' as any, width: '100%' },
  },
  sectionLabel: {
    fontFamily: 'InterSemiBold',
    fontSize: 10,
    letterSpacing: 3,
    color: '#D0AE55',
    marginBottom: 12,
    textTransform: 'uppercase',
  },
  headerRow: {
    marginBottom: 48,
    gap: 20,
  },
  headerRowDesktop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  heading: {
    fontFamily: 'Anton',
    fontSize: 34,
    color: '#FAF9FB',
    lineHeight: 40,
  },
  headingDesktop: {
    fontSize: 48,
    lineHeight: 54,
  },
  headerCta: {
    alignSelf: 'flex-start',
    gap: 5,
  },
  headerCtaText: {
    fontFamily: 'InterSemiBold',
    fontSize: 13,
    color: '#FAF9FB',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  headerCtaLine: {
    height: 1,
    backgroundColor: '#D0AE55',
    width: '100%',
  },

  // Grid
  grid: {
    flexDirection: 'column',
    gap: 16,
    marginBottom: 48,
  },
  gridDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 20,
  },

  // Card
  card: {
    backgroundColor: '#130019',
    borderRadius: 3,
    overflow: 'hidden',
    _web: {
      width: 'calc(50% - 10px)' as any,
      cursor: 'pointer' as any,
    },
  },
  thumbnailWrap: {
    width: '100%',
    aspectRatio: 16 / 9,
    position: 'relative',
  },
  thumbnail: {
    width: '100%',
    height: '100%',
  },
  thumbnailOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(13,0,19,0.35)',
  },
  playBadge: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(223,181,12,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playIcon: {
    color: '#0D0013',
    fontSize: 12,
    marginLeft: 2,
  },
  cardBody: {
    padding: 16,
    paddingBottom: 20,
  },
  episodeMeta: {
    fontFamily: 'Inter',
    fontSize: 11,
    color: 'rgba(250,249,251,0.35)',
    letterSpacing: 0.3,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  cardTitle: {
    fontFamily: 'InterSemiBold',
    fontSize: 15,
    color: '#FAF9FB',
    lineHeight: 22,
  },

  // Bottom CTA banner
  ctaBanner: {
    borderWidth: 1,
    borderColor: 'rgba(223,181,12,0.25)',
    borderRadius: 3,
    paddingVertical: 32,
    paddingHorizontal: 32,
    backgroundColor: 'rgba(223,181,12,0.04)',
    alignItems: 'center',
    gap: 12,
  },
  ctaBannerLabel: {
    fontFamily: 'InterSemiBold',
    fontSize: 10,
    letterSpacing: 3,
    color: '#D0AE55',
    textTransform: 'uppercase',
  },
  ctaBannerText: {
    fontFamily: 'Inter',
    fontSize: 16,
    color: 'rgba(250,249,251,0.6)',
    textAlign: 'center',
    lineHeight: 26,
    maxWidth: 480,
  },
  ctaBannerButton: {
    marginTop: 8,
    backgroundColor: '#D0AE55',
    borderRadius: 3,
    paddingVertical: 13,
    paddingHorizontal: 28,
  },
  ctaBannerButtonText: {
    fontFamily: 'InterSemiBold',
    color: '#0D0013',
    fontSize: 14,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
});
