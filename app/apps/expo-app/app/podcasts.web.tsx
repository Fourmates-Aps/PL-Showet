import { useMemo, useState } from 'react';
import { TextInput, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { IconSearch } from '@tabler/icons-react-native';
import { PageHero, PageShell } from '@/components/landing/PageShell';
import { ContentGridSection } from '@/components/landing/ContentGrid';
import { PodcastPlayer } from '@/components/landing/PodcastPlayer';
import { usePublicPodcasts } from '@/api/content';
import { Episode } from '@/types/Content';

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
  const [playing, setPlaying] = useState<Episode | null>(null);
  const [query, setQuery] = useState('');

  const episodes = useMemo(() => data ?? [], [data]);
  const q = query.trim().toLowerCase();

  const results = useMemo(
    () => (q ? featuredFirst(episodes.filter((e) => matchesQuery(e, q))) : []),
    [episodes, q],
  );
  const featured = useMemo(() => episodes.filter(isFeatured), [episodes]);
  const rest = useMemo(() => episodes.filter((e) => !isFeatured(e)), [episodes]);

  return (
    <>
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
          </View>
        </View>

        {isLoading ? (
          <ContentGridSection items={[]} isLoading heading="ALLE AFSNIT" emptyText="" />
        ) : q ? (
          <ContentGridSection
            items={results}
            isLoading={false}
            heading={`SØGERESULTATER (${results.length})`}
            emptyText="Ingen afsnit matcher din søgning."
            onItemPress={setPlaying}
          />
        ) : (
          <>
            {featured.length > 0 && (
              <ContentGridSection
                items={featured}
                isLoading={false}
                heading="FREMHÆVET"
                emptyText=""
                onItemPress={setPlaying}
              />
            )}
            {rest.length > 0 && (
              <ContentGridSection
                items={rest}
                isLoading={false}
                heading="ALLE AFSNIT"
                emptyText="Der er ingen afsnit at vise lige nu."
                onItemPress={setPlaying}
              />
            )}
          </>
        )}

        {/* Keep the last row clear of the docked player. */}
        {!!playing && <View style={{ height: 150 }} />}
      </PageShell>

      {!!playing && <PodcastPlayer episode={playing} onClose={() => setPlaying(null)} />}
    </>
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
});
