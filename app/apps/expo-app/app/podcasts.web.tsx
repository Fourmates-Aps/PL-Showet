import { useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { IconSearch } from '@tabler/icons-react-native';
import { PageHero, PageShell } from '@/components/landing/PageShell';
import { ContentGridSection } from '@/components/landing/ContentGrid';
import { usePublicPlayer } from '@/components/landing/PublicPlayerProvider';
import { usePublicPodcasts } from '@/api/content';
import { Episode } from '@/types/Content';

type FilterKey = 'all' | 'free' | 'premium' | 'featured' | 'audio' | 'video';

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: 'all', label: 'Alle' },
  { key: 'free', label: 'Gratis' },
  { key: 'premium', label: 'Premium' },
  { key: 'featured', label: 'Fremhævet' },
  { key: 'audio', label: 'Kun lyd' },
  { key: 'video', label: 'Kun video' },
];

/** An episode carries a video track when it is video-typed or has a video playback id. */
const hasVideo = (e: Episode) => e.content_type === 'Video' || !!e.video_playback_id;

const filterPredicates: Record<FilterKey, (e: Episode) => boolean> = {
  all: () => true,
  free: (e) => !e.premium,
  premium: (e) => !!e.premium,
  featured: (e) => !!e.featured,
  audio: (e) => !hasVideo(e),
  video: (e) => hasVideo(e),
};

const isFeatured = (e: Episode) => !!e.premium || !!e.featured;

// Premium/featured episodes first, newest-first order preserved within each group.
const featuredFirst = (list: Episode[]) => [
  ...list.filter(isFeatured),
  ...list.filter((e) => !isFeatured(e)),
];

const matchesQuery = (e: Episode, q: string) =>
  e.title?.toLowerCase().includes(q) ||
  e.tag?.toLowerCase().includes(q) ||
  e.description?.toLowerCase().includes(q);

export default function PodcastsPage() {
  const { data, isLoading } = usePublicPodcasts();
  const { playing, playEpisode } = usePublicPlayer();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterKey>('all');

  const episodes = useMemo(() => data ?? [], [data]);
  const q = query.trim().toLowerCase();

  // Apply the active category filter, then narrow by search text.
  const filtered = useMemo(() => episodes.filter(filterPredicates[filter]), [episodes, filter]);
  const results = useMemo(
    () => featuredFirst(q ? filtered.filter((e) => matchesQuery(e, q)) : filtered),
    [filtered, q],
  );

  // Default (no search, no active filter) keeps the featured/rest split; any
  // search or filter collapses into a single flat results grid.
  const isBrowsing = !q && filter === 'all';
  const featured = useMemo(() => episodes.filter(isFeatured), [episodes]);
  const rest = useMemo(() => episodes.filter((e) => !isFeatured(e)), [episodes]);

  const activeLabel = FILTERS.find((f) => f.key === filter)?.label ?? '';
  const resultsHeading = q
    ? `SØGERESULTATER (${results.length})`
    : `${activeLabel.toUpperCase()} (${results.length})`;

  return (
    <PageShell
      metaTitle="Podcasts — PL Showet"
        metaDescription="Ugentlige Premier League-podcasts fra PL Showet: dybe analyser, skarpe meninger og masser af passion."
      >
        <PageHero
          eyebrow="LYT MED"
          title={'PODCASTS\nFRA PL SHOWET'}
          subtitle="Ugentlige afsnit med dybe analyser, skarpe meninger og masser af Premier League-passion. Lyt gratis — premium-afsnit får en 30 sekunders forhåndsvisning."
        />

        <View style={styles.searchWrap}>
          <View style={styles.searchInner}>
            <View style={styles.searchBox}>
              <IconSearch size={18} color="rgba(250,249,251,0.45)" />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Søg efter afsnit…"
                placeholderTextColor="rgba(250,249,251,0.35)"
                style={styles.searchInput}
                returnKeyType="search"
              />
            </View>

            <View style={styles.filterRow}>
              {FILTERS.map((f) => {
                const active = filter === f.key;
                return (
                  <Pressable
                    key={f.key}
                    onPress={() => setFilter(f.key)}
                    style={[styles.chip, active && styles.chipActive]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{f.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>

        {isLoading ? (
          <ContentGridSection items={[]} isLoading heading="ALLE AFSNIT" emptyText="" />
        ) : isBrowsing ? (
          <>
            {featured.length > 0 && (
              <ContentGridSection
                items={featured}
                isLoading={false}
                heading="FREMHÆVET"
                emptyText=""
                onItemPress={playEpisode}
              />
            )}
            {rest.length > 0 && (
              <ContentGridSection
                items={rest}
                isLoading={false}
                heading="ALLE AFSNIT"
                emptyText="Der er ingen afsnit at vise lige nu."
                onItemPress={playEpisode}
              />
            )}
          </>
        ) : (
          <ContentGridSection
            items={results}
            isLoading={false}
            heading={resultsHeading}
            emptyText="Ingen afsnit matcher dit filter."
            onItemPress={playEpisode}
          />
        )}

        {/* Keep the last row clear of the docked player. */}
        {!!playing && <View style={{ height: 150 }} />}
    </PageShell>
  );
}

const styles = StyleSheet.create({
  searchWrap: {
    backgroundColor: '#0D0013',
    paddingTop: 40,
    paddingHorizontal: 24,
  },
  searchInner: {
    _web: {
      maxWidth: 1280,
      marginHorizontal: 'auto' as any,
      width: '100%',
      paddingHorizontal: 16,
    },
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#130019',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 8,
    paddingHorizontal: 14,
    height: 48,
    maxWidth: 460,
  },
  searchInput: {
    flex: 1,
    fontFamily: 'Inter',
    fontSize: 15,
    color: '#FAF9FB',
    height: '100%',
    _web: { outlineStyle: 'none' as any },
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginTop: 16,
  },
  chip: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    borderRadius: 999,
    paddingHorizontal: 16,
    height: 36,
    justifyContent: 'center',
    backgroundColor: '#130019',
    _web: { cursor: 'pointer' as any },
  },
  chipActive: {
    backgroundColor: '#FAF9FB',
    borderColor: '#FAF9FB',
  },
  chipText: {
    fontFamily: 'InterSemiBold',
    fontSize: 12,
    letterSpacing: 0.4,
    color: 'rgba(250,249,251,0.7)',
  },
  chipTextActive: {
    color: '#0D0013',
  },
});
