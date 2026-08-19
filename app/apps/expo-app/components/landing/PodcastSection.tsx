import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { router } from 'expo-router';
import { IconArrowRight } from '@tabler/icons-react-native';
import { usePublicLatestContent } from '@/api/content';
import { ContentCard } from '@/components/landing/ContentCard';
import { useScrollFade } from '@/components/landing/useScrollFade';

const GOLD = '#D0AE55';

/* How many cards the strip shows. Four fills a desktop row and stacks 2x2 on mobile. */
const LIMIT = 4;

export const PodcastSection = () => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  /* Real published content, newest first — getPublicContent orders by created_at
     descending, so "latest added" is exactly what arrives. This strip used to
     render four hard-coded placeholder episodes dated May 2024. */
  const { data: episodes, isLoading } = usePublicLatestContent(LIMIT);

  const headerRef = useScrollFade({ y: 24 });
  const gridRef = useScrollFade({ y: 36, delay: 0.1 });

  return (
    <View style={styles.container}>
      <View style={styles.inner}>
        <View ref={headerRef} style={styles.header}>
          <Text style={[styles.sectionTitle, isDesktop && styles.sectionTitleDesktop]}>
            NYESTE PODCASTS
          </Text>
          <Pressable onPress={() => router.push('/oplev-podcasts')} style={styles.seeAllRow}>
            <Text style={styles.seeAll}>SE ALLE PODCASTS</Text>
            <IconArrowRight size={13} color="rgba(250,249,251,0.45)" />
          </Pressable>
        </View>

        <View ref={gridRef} style={[styles.grid, isDesktop && styles.gridDesktop]}>
          {isLoading
            ? /* Skeletons hold the strip open so the rest of the page does not
                 jump upward while the request is in flight. */
              Array.from({ length: LIMIT }, (_, i) => <View key={i} style={styles.skeleton} />)
            : episodes?.map((episode) => <ContentCard key={episode.id} item={episode} />)}
        </View>

        <Pressable style={styles.seeAllBtn} onPress={() => router.push('/oplev-podcasts')}>
          <Text style={styles.seeAllBtnText}>Se alle podcasts</Text>
          <IconArrowRight size={15} color="#0D0013" />
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#130019',
    paddingVertical: 80,
    paddingHorizontal: 24,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  inner: {
    _web: {
      maxWidth: 1280,
      marginHorizontal: 'auto' as any,
      width: '100%',
      paddingHorizontal: 16,
    },
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 32,
  },
  sectionTitle: {
    fontFamily: 'Anton',
    fontSize: 24,
    color: '#FAF9FB',
    letterSpacing: 0.3,
  },
  sectionTitleDesktop: {
    fontSize: 32,
  },
  seeAllRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  seeAll: {
    fontFamily: 'InterSemiBold',
    fontSize: 11,
    color: 'rgba(250,249,251,0.45)',
    letterSpacing: 0.8,
  },
  seeAllBtn: {
    alignSelf: 'center',
    marginTop: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: GOLD,
    borderRadius: 3,
    paddingVertical: 14,
    paddingHorizontal: 28,
    _web: { cursor: 'pointer' as any },
  },
  seeAllBtnText: {
    fontFamily: 'InterSemiBold',
    fontSize: 13,
    color: '#0D0013',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  skeleton: {
    aspectRatio: 3 / 4,
    borderRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  /* CSS grid rather than a flex row: ContentCard has no fixed width, so a flex
     row sizes each card to its own content — the first card ballooned and the
     last overflowed the container. Same approach as ContentGrid. */
  grid: {
    flexDirection: 'column',
    gap: 16,
    _web: {
      display: 'grid' as any,
      gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))' as any,
      gap: 16,
    },
  },
  gridDesktop: {
    _web: {
      gridTemplateColumns: `repeat(${LIMIT}, 1fr)` as any,
    },
  },
});
