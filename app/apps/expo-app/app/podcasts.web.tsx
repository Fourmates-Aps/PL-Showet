import { useEffect, useMemo, useState } from 'react';
// eslint-disable-next-line no-restricted-imports -- landing pages use RN Text directly (see ContentGrid/ContentCard); the themed @/components/text/Text is variant-driven and wrong for plain chip/sort labels.
import { Pressable, Text, TextInput, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { IconArrowsSort, IconCheck, IconChevronDown, IconSearch, IconX } from '@tabler/icons-react-native';
import { PageHero, PageShell } from '@/components/landing/PageShell';
import { ContentGridSection } from '@/components/landing/ContentGrid';
import { usePublicPlayer } from '@/components/landing/PublicPlayerProvider';
import { usePublicPodcasts } from '@/api/content';
import { Episode } from '@/types/Content';

type FilterKey = 'free' | 'premium' | 'featured' | 'audio' | 'video';
type SortKey = 'newest' | 'oldest' | 'longest' | 'title';

/** An episode carries a video track when it is video-typed or has a video playback id. */
const hasVideo = (e: Episode) => e.content_type === 'Video' || !!e.video_playback_id;

const predicates: Record<FilterKey, (e: Episode) => boolean> = {
  free: (e) => !e.premium,
  premium: (e) => !!e.premium,
  featured: (e) => !!e.featured,
  audio: (e) => !hasVideo(e),
  video: (e) => hasVideo(e),
};

// Faceted filtering: OR within a group, AND across groups. Selecting both chips
// in a group (e.g. Gratis + Premium) widens rather than emptying the results.
const ACCESS_KEYS: FilterKey[] = ['free', 'premium'];
const FORMAT_KEYS: FilterKey[] = ['audio', 'video'];

const FILTER_GROUPS: { title: string; chips: { key: FilterKey; label: string }[] }[] = [
  {
    title: 'Adgang',
    chips: [
      { key: 'free', label: 'Gratis' },
      { key: 'premium', label: 'Premium' },
      { key: 'featured', label: 'Fremhævet' },
    ],
  },
  {
    title: 'Format',
    chips: [
      { key: 'audio', label: 'Kun lyd' },
      { key: 'video', label: 'Kun video' },
    ],
  },
];

const SORTS: { key: SortKey; label: string }[] = [
  { key: 'newest', label: 'Nyeste først' },
  { key: 'oldest', label: 'Ældste først' },
  { key: 'longest', label: 'Længste' },
  { key: 'title', label: 'Titel (A–Å)' },
];

const sorters: Record<SortKey, (a: Episode, b: Episode) => number> = {
  newest: (a, b) => +new Date(b.created_at) - +new Date(a.created_at),
  oldest: (a, b) => +new Date(a.created_at) - +new Date(b.created_at),
  longest: (a, b) => (b.duration || 0) - (a.duration || 0),
  title: (a, b) => (a.title || '').localeCompare(b.title || '', 'da'),
};

const matchesFilters = (e: Episode, selected: Set<FilterKey>) => {
  if (selected.size === 0) return true;
  const accessSel = ACCESS_KEYS.filter((k) => selected.has(k));
  const formatSel = FORMAT_KEYS.filter((k) => selected.has(k));
  const accessOk = accessSel.length === 0 || accessSel.some((k) => predicates[k](e));
  const formatOk = formatSel.length === 0 || formatSel.some((k) => predicates[k](e));
  const featuredOk = !selected.has('featured') || predicates.featured(e);
  return accessOk && formatOk && featuredOk;
};

const isFeatured = (e: Episode) => !!e.premium || !!e.featured;

// Premium/featured episodes first, newest-first order preserved within each group.
const featuredFirst = (list: Episode[]) => [...list.filter(isFeatured), ...list.filter((e) => !isFeatured(e))];

const matchesQuery = (e: Episode, q: string) =>
  e.title?.toLowerCase().includes(q) || e.tag?.toLowerCase().includes(q) || e.description?.toLowerCase().includes(q);

const SortMenu = ({ value, onChange }: { value: SortKey; onChange: (v: SortKey) => void }) => {
  const [open, setOpen] = useState(false);
  const current = SORTS.find((s) => s.key === value);

  // Close on any outside click (web-only page, so document is available).
  useEffect(() => {
    if (!open) return;
    const onDoc = () => setOpen(false);
    document.addEventListener('click', onDoc);
    return () => document.removeEventListener('click', onDoc);
  }, [open]);

  return (
    <View style={styles.sortWrap}>
      <Pressable
        style={styles.sortBtn}
        onPress={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
      >
        <IconArrowsSort size={15} color="rgba(250,249,251,0.7)" />
        <Text style={styles.sortBtnText}>{current?.label}</Text>
        <IconChevronDown size={14} color="rgba(250,249,251,0.5)" />
      </Pressable>

      {open && (
        <View style={styles.sortMenu}>
          {SORTS.map((s) => {
            const active = s.key === value;
            return (
              <Pressable
                key={s.key}
                style={styles.sortItem}
                onPress={(e) => {
                  e.stopPropagation();
                  onChange(s.key);
                  setOpen(false);
                }}
              >
                <Text style={[styles.sortItemText, active && styles.sortItemTextActive]}>{s.label}</Text>
                {active && <IconCheck size={15} color="#FAF9FB" />}
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
};

export default function PodcastsPage() {
  const { data, isLoading } = usePublicPodcasts();
  const { playing, playEpisode } = usePublicPlayer();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Set<FilterKey>>(new Set());
  const [sort, setSort] = useState<SortKey>('newest');

  const episodes = useMemo(() => data ?? [], [data]);
  const q = query.trim().toLowerCase();

  const toggleFilter = (key: FilterKey) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  // Filter (faceted) → search → sort.
  const results = useMemo(() => {
    const filtered = episodes.filter((e) => matchesFilters(e, selected) && (!q || matchesQuery(e, q)));
    return [...filtered].sort(sorters[sort]);
  }, [episodes, selected, q, sort]);

  // The featured/rest split is the default browse view; any search, filter, or
  // non-default sort collapses into a single ordered results grid.
  const isBrowsing = !q && selected.size === 0 && sort === 'newest';
  const featured = useMemo(() => episodes.filter(isFeatured), [episodes]);
  const rest = useMemo(() => featuredFirst(episodes.filter((e) => !isFeatured(e))), [episodes]);

  const resultsHeading = q ? `SØGERESULTATER (${results.length})` : `RESULTATER (${results.length})`;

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
          <View style={styles.topControls}>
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
            <SortMenu value={sort} onChange={setSort} />
          </View>

          <View style={styles.filterRow}>
            {FILTER_GROUPS.map((group, gi) => (
              <View key={group.title} style={styles.filterGroup}>
                {group.chips.map((c) => {
                  const active = selected.has(c.key);
                  return (
                    <Pressable
                      key={c.key}
                      onPress={() => toggleFilter(c.key)}
                      style={[styles.chip, active && styles.chipActive]}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>{c.label}</Text>
                    </Pressable>
                  );
                })}
                {gi < FILTER_GROUPS.length - 1 && <View style={styles.groupDivider} />}
              </View>
            ))}

            {selected.size > 0 && (
              <Pressable onPress={() => setSelected(new Set())} style={styles.clearChip} accessibilityRole="button">
                <IconX size={13} color="rgba(250,249,251,0.7)" />
                <Text style={styles.clearChipText}>Ryd filtre</Text>
              </Pressable>
            )}
          </View>
        </View>
      </View>

      {isLoading ? (
        <ContentGridSection items={[]} isLoading heading="ALLE AFSNIT" emptyText="" />
      ) : isBrowsing ? (
        <>
          {featured.length > 0 && (
            <ContentGridSection items={featured} isLoading={false} heading="FREMHÆVET" emptyText="" onItemPress={playEpisode} />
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
          emptyText="Ingen afsnit matcher dine filtre."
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
      marginHorizontal: 'auto' as unknown as number,
      width: '100%',
      paddingHorizontal: 16,
    },
  },
  topControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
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
    flex: 1,
    minWidth: 240,
    maxWidth: 460,
  },
  searchInput: {
    flex: 1,
    fontFamily: 'Inter',
    fontSize: 15,
    color: '#FAF9FB',
    height: '100%',
    _web: { outlineStyle: 'none' as unknown as undefined },
  },
  sortWrap: {
    position: 'relative',
    zIndex: 20,
  },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 48,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: '#130019',
    _web: { cursor: 'pointer' as unknown as undefined },
  },
  sortBtnText: {
    fontFamily: 'InterSemiBold',
    fontSize: 13,
    color: '#FAF9FB',
  },
  sortMenu: {
    position: 'absolute',
    top: 54,
    right: 0,
    minWidth: 200,
    backgroundColor: '#160020',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 10,
    paddingVertical: 6,
    zIndex: 30,
    _web: { boxShadow: '0 12px 32px rgba(0,0,0,0.5)' as unknown as undefined },
  },
  sortItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    _web: { cursor: 'pointer' as unknown as undefined },
  },
  sortItemText: {
    fontFamily: 'Inter',
    fontSize: 14,
    color: 'rgba(250,249,251,0.6)',
  },
  sortItemTextActive: {
    fontFamily: 'InterSemiBold',
    color: '#FAF9FB',
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginTop: 16,
  },
  filterGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  groupDivider: {
    width: 1,
    height: 20,
    backgroundColor: 'rgba(255,255,255,0.12)',
    marginHorizontal: 4,
  },
  chip: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    borderRadius: 999,
    paddingHorizontal: 16,
    height: 36,
    justifyContent: 'center',
    backgroundColor: '#130019',
    _web: { cursor: 'pointer' as unknown as undefined },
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
  clearChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 999,
    _web: { cursor: 'pointer' as unknown as undefined },
  },
  clearChipText: {
    fontFamily: 'InterSemiBold',
    fontSize: 12,
    letterSpacing: 0.4,
    color: 'rgba(250,249,251,0.7)',
  },
});
