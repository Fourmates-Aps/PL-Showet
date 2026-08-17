import { useMemo, useState } from 'react';
// eslint-disable-next-line no-restricted-imports -- landing pages use RN Text directly (see ContentGrid/ContentCard); the themed @/components/text/Text is variant-driven and wrong for plain chip/sort labels.
import { Image, Pressable, Text, TextInput, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { IconArrowsSort, IconCheck, IconChevronDown, IconSearch, IconX } from '@tabler/icons-react-native';
import { router } from 'expo-router';
import { PageHero, PageShell } from '@/components/landing/PageShell';
import { ContentGridSection } from '@/components/landing/ContentGrid';
import { PodcastAudioPlayer } from '@/components/podcast/PodcastAudioPlayer';
import { VideoPlayer } from '@/components/landing/VideoPlayer';
import { usePublicEpisodes } from '@/api/content';
import { usePodcastCategories } from '@/api/podcastCategories';
import { Episode } from '@/types/Content';

type FilterKey = 'free' | 'premium' | 'audio' | 'video';
type SortKey = 'newest' | 'oldest' | 'longest' | 'title';

/** An episode carries a video track when it is video-typed or has a video playback id. */
const hasVideo = (e: Episode) => e.content_type === 'Video' || !!e.video_playback_id;

const predicates: Record<FilterKey, (e: Episode) => boolean> = {
  free: (e) => !e.premium,
  premium: (e) => !!e.premium,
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
      { key: 'premium', label: 'Medlemsindhold' },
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
  return accessOk && formatOk;
};

const matchesQuery = (e: Episode, q: string) =>
  e.title?.toLowerCase().includes(q) || e.tag?.toLowerCase().includes(q) || e.description?.toLowerCase().includes(q);

// A category is a collection id; episodes belong to it via content.collection.
type Category = string;

const CATEGORY_FALLBACK = '/images/app/pls-hosts.png';

const SortMenu = ({ value, onChange }: { value: SortKey; onChange: (v: SortKey) => void }) => {
  const [open, setOpen] = useState(false);
  const current = SORTS.find((s) => s.key === value);

  return (
    <View style={styles.sortWrap}>
      <Pressable style={styles.sortBtn} onPress={() => setOpen((o) => !o)}>
        <IconArrowsSort size={15} color="rgba(250,249,251,0.7)" />
        <Text style={styles.sortBtnText}>{current?.label}</Text>
        <IconChevronDown size={14} color="rgba(250,249,251,0.5)" />
      </Pressable>

      {open && (
        <>
          {/* Full-viewport backdrop closes the menu on any outside click.
              Reliable on RN-Web (unlike a document listener + ref.contains,
              which mis-reported the ref as an ancestor of the portaled menu). */}
          <Pressable style={styles.sortBackdrop} onPress={() => setOpen(false)} />
          <View style={styles.sortMenu}>
            {SORTS.map((s) => {
              const active = s.key === value;
              return (
                <Pressable
                  key={s.key}
                  style={styles.sortItem}
                  onPress={() => {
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
        </>
      )}
    </View>
  );
};

export default function PodcastsPage() {
  const { data, isLoading, isError, refetch } = usePublicEpisodes();
  const { data: categories = [] } = usePodcastCategories();
  // The new player, opened as an overlay. Public visitors are never entitled, so
  // premium episodes play the 30s preview then surface the paywall (→ /auth).
  const [playingEpisode, setPlayingEpisode] = useState<Episode | null>(null);
  // When a video episode's stream can't load (Mux still processing → 412), fall back
  // to its audio track instead of leaving the viewer on a dead video overlay.
  const [videoFellBackToAudio, setVideoFellBackToAudio] = useState(false);

  const openEpisode = (e: Episode) => {
    setVideoFellBackToAudio(false);
    setPlayingEpisode(e);
  };
  const closePlayer = () => {
    setPlayingEpisode(null);
    setVideoFellBackToAudio(false);
  };
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Set<FilterKey>>(new Set());
  const [sort, setSort] = useState<SortKey>('newest');

  const [category, setCategory] = useState<Category | null>(null);
  // Web-only pointer hover for the category ("feature") tiles — golden border on
  // hover, matching the platform card hover (Rejser cards, etc.).
  const [hoveredCat, setHoveredCat] = useState<Category | null>(null);

  const episodes = useMemo(() => data ?? [], [data]);
  const q = query.trim().toLowerCase();

  const toggleFilter = (key: FilterKey) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  // One tile per admin-managed category (collection). Cover: the category's own
  // image; else the first episode's artwork; else the house fallback. Empty
  // categories are hidden so tiles always map to something playable.
  const tiles = useMemo(
    () =>
      categories
        .map((c) => {
          const inCat = episodes.filter((e) => e.collection === c.id);
          const withImg = inCat.find((e) => e.image);
          return { key: c.id, label: c.name, image: c.image ?? withImg?.image ?? CATEGORY_FALLBACK, count: inCat.length };
        })
        .filter((t) => t.count > 0),
    [episodes, categories],
  );

  // Category tile → faceted filters → search → sort (newest first by default).
  const results = useMemo(() => {
    const filtered = episodes.filter(
      (e) => (!category || e.collection === category) && matchesFilters(e, selected) && (!q || matchesQuery(e, q)),
    );
    return [...filtered].sort(sorters[sort]);
  }, [episodes, category, selected, q, sort]);

  const activeCat = categories.find((c) => c.id === category);
  const heading = activeCat ? activeCat.name.toUpperCase() : 'ALLE AFSNIT';

  // Default browse view (no category / filters / search / custom sort): surface the
  // members' premium episodes first, then the latest free episodes. Any active
  // filter, search, category or non-default sort collapses back to the single
  // faceted grid so the user's controls win.
  const isBrowsing = !category && selected.size === 0 && !q && sort === 'newest';
  const premiumItems = useMemo(() => episodes.filter((e) => e.premium).sort(sorters.newest), [episodes]);
  const latestItems = useMemo(() => episodes.filter((e) => !e.premium).sort(sorters.newest), [episodes]);

  return (
    <>
    <PageShell
      metaTitle="Podcasts — PL Showet"
      metaDescription="Ugentlige Premier League-podcasts fra PL Showet: dybe analyser, skarpe meninger og masser af passion."
    >
      <PageHero title="PODCASTS" hideCta />

      {/* Category tiles */}
      <View style={styles.catWrap}>
        <View style={styles.catInner}>
          <View style={styles.catRow}>
            {tiles.map((t) => {
              const active = category === t.key;
              return (
                <Pressable
                  key={t.key}
                  onPress={() => setCategory(active ? null : t.key)}
                  onHoverIn={() => setHoveredCat(t.key)}
                  onHoverOut={() => setHoveredCat(null)}
                  style={[
                    styles.catTile,
                    active && styles.catTileActive,
                    hoveredCat === t.key && styles.catTileHover,
                  ]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                >
                  <Image source={{ uri: t.image }} style={styles.catImg} resizeMode="cover" />
                  <View style={styles.catOverlay} />
                  <View style={styles.catLabelWrap}>
                    <Text style={styles.catLabel}>{t.label}</Text>
                    <Text style={styles.catCount}>{t.count} afsnit</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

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

            {(selected.size > 0 || !!category) && (
              <Pressable
                onPress={() => {
                  setSelected(new Set());
                  setCategory(null);
                }}
                style={styles.clearChip}
                accessibilityRole="button"
              >
                <IconX size={13} color="rgba(250,249,251,0.7)" />
                <Text style={styles.clearChipText}>Ryd filtre</Text>
              </Pressable>
            )}
          </View>
        </View>
      </View>

      {isError ? (
        <View style={styles.errorWrap}>
          <View style={styles.errorInner}>
            <Text style={styles.errorTitle}>Kunne ikke indlæse afsnit</Text>
            <Text style={styles.errorText}>Der opstod en fejl. Tjek din forbindelse og prøv igen.</Text>
            <Pressable style={styles.retryBtn} onPress={() => refetch()} accessibilityRole="button">
              <Text style={styles.retryBtnText}>Prøv igen</Text>
            </Pressable>
          </View>
        </View>
      ) : isBrowsing ? (
        <>
          {/* Premium (members') content first … */}
          {(isLoading || premiumItems.length > 0) && (
            <ContentGridSection
              items={premiumItems}
              isLoading={isLoading}
              heading="MEDLEMSINDHOLD"
              emptyText=""
              onItemPress={openEpisode}
            />
          )}
          {/* … then the latest free episodes. */}
          <ContentGridSection
            items={latestItems}
            isLoading={isLoading}
            heading="NYESTE AFSNIT"
            emptyText="Ingen afsnit endnu."
            onItemPress={openEpisode}
          />
        </>
      ) : (
        <ContentGridSection
          items={results}
          isLoading={isLoading}
          heading={heading}
          emptyText="Ingen afsnit matcher dine filtre."
          onItemPress={openEpisode}
        />
      )}
    </PageShell>

      {/* New player, as an overlay — rendered OUTSIDE PageShell so its fixed
          positioning anchors to the viewport (PageShell's scroll transforms would
          otherwise contain it). Video uses its own full-screen overlay; audio is
          centred in a dark modal. Public → not entitled → 30s preview + paywall. */}
      {playingEpisode &&
        (hasVideo(playingEpisode) && !videoFellBackToAudio ? (
          <VideoPlayer
            episode={playingEpisode}
            onClose={closePlayer}
            entitled={false}
            onError={() => {
              // Video can't play (Mux still processing / unavailable). If the episode
              // has an audio track, seamlessly switch to it; otherwise VideoPlayer keeps
              // showing its own error overlay + retry.
              if (playingEpisode.playback_id) setVideoFellBackToAudio(true);
            }}
          />
        ) : (
          <View style={styles.audioOverlay}>
            <Pressable style={styles.audioBackdrop} onPress={closePlayer} />
            <View style={styles.audioModal}>
              <Pressable
                style={styles.audioClose}
                onPress={closePlayer}
                accessibilityRole="button"
                accessibilityLabel="Luk"
              >
                <IconX size={20} color="#FAF9FB" />
              </Pressable>
              {videoFellBackToAudio && (
                <Text style={styles.fallbackNote}>Videoen bliver stadig behandlet — vi afspiller lyden så længe.</Text>
              )}
              <PodcastAudioPlayer episode={playingEpisode} entitled={false} onUpgrade={() => router.push('/priser')} />
            </View>
          </View>
        ))}
    </>
  );
}

const styles = StyleSheet.create({
  errorWrap: {
    backgroundColor: '#0D0013',
    paddingVertical: 72,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  errorInner: {
    alignItems: 'center',
    gap: 10,
    maxWidth: 420,
  },
  errorTitle: {
    fontFamily: 'Anton',
    fontSize: 22,
    color: '#FAF9FB',
    letterSpacing: 0.3,
    textAlign: 'center',
  },
  errorText: {
    fontFamily: 'Inter',
    fontSize: 14,
    lineHeight: 20,
    color: 'rgba(250,249,251,0.6)',
    textAlign: 'center',
  },
  retryBtn: {
    marginTop: 8,
    backgroundColor: '#D0AE55',
    borderRadius: 999,
    paddingVertical: 12,
    paddingHorizontal: 26,
    _web: { cursor: 'pointer' as any },
  },
  retryBtnText: {
    fontFamily: 'InterBold',
    fontSize: 13,
    letterSpacing: 0.8,
    color: '#0D0013',
    textTransform: 'uppercase',
  },
  fallbackNote: {
    fontFamily: 'Inter',
    fontSize: 13,
    lineHeight: 19,
    color: '#FBBF24',
    textAlign: 'center',
    marginBottom: 14,
    paddingHorizontal: 8,
  },
  audioOverlay: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    _web: {
      position: 'fixed' as any,
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      height: '100vh' as any,
      zIndex: 1100,
      // Scroll if the player is taller than a short viewport (never clip the art).
      overflowY: 'auto' as any,
      boxSizing: 'border-box' as any,
    },
  },
  audioBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(3,0,6,0.88)',
  },
  audioModal: {
    position: 'relative',
    width: '100%',
    maxWidth: 560,
  },
  audioClose: {
    position: 'absolute',
    top: -14,
    right: -6,
    zIndex: 2,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1C1625',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    _web: { cursor: 'pointer' as any },
  },
  catWrap: {
    backgroundColor: '#0D0013',
    paddingTop: 40,
    paddingHorizontal: 24,
  },
  catInner: {
    _web: {
      maxWidth: 1280,
      marginHorizontal: 'auto' as unknown as number,
      width: '100%',
      paddingHorizontal: 16,
    },
  },
  catRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  catTile: {
    flexGrow: 1,
    flexBasis: 200,
    minWidth: 180,
    aspectRatio: 16 / 10,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.08)',
    _web: { cursor: 'pointer' as unknown as undefined, transition: 'border-color 0.2s ease' as any },
  },
  catTileActive: {
    borderColor: '#D0AE55',
  },
  catTileHover: {
    borderColor: '#F2C94C',
  },
  catImg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  catOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(13,0,19,0.45)',
    _web: {
      background: 'linear-gradient(to top, rgba(13,0,19,0.92) 0%, rgba(13,0,19,0.15) 55%, rgba(13,0,19,0.1) 100%)' as unknown as undefined,
    },
  },
  catLabelWrap: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 12,
  },
  catLabel: {
    fontFamily: 'Anton',
    fontSize: 18,
    color: '#FAF9FB',
    letterSpacing: 0.3,
  },
  catCount: {
    fontFamily: 'InterSemiBold',
    fontSize: 10,
    color: '#D0AE55',
    letterSpacing: 0.5,
    marginTop: 2,
    textTransform: 'uppercase',
  },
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
    // Own stacking context above the filter row + grid, so the open sort menu
    // (anchored inside this row) paints over them instead of behind.
    position: 'relative',
    zIndex: 100,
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
    zIndex: 1000,
  },
  sortBackdrop: {
    _web: { position: 'fixed' as unknown as undefined },
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 40,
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
    zIndex: 50,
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
