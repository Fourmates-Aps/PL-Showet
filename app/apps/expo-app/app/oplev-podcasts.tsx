import { useEffect, useMemo, useRef, useState } from "react";
// eslint-disable-next-line no-restricted-imports -- mirrors the web page, which styles RN primitives directly.
import { Image, Modal, Pressable, Text, TextInput, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { IconArrowsSort, IconCheck, IconChevronDown, IconSearch, IconX } from "@tabler/icons-react-native";
import { PageHero, PageShell } from "@/components/landing/PageShell";
import { ContentGridSection } from "@/components/landing/ContentGrid";
import { usePublicEpisodes } from "@/api/content";
import { usePodcastCategories } from "@/api/podcastCategories";
import { Episode } from "@/types/Content";
import { webAsset } from "@/utils/webAsset";
import { VideoPlayer } from "@/components/landing/VideoPlayer";
import { PodcastAudioPlayer } from "@/components/podcast/PodcastAudioPlayer";
import { PlayerBackdrop } from "@/components/mediaPlayer/PlayerBackdrop";

/**
 * Native twin of `oplev-podcasts.web.tsx`.
 *
 * Browsing is identical: category tiles, search, the two faceted filter groups,
 * the sort menu, and the premium-then-latest default view. All of it runs on the
 * same hooks, so the same admin-managed content appears.
 *
 * Playback matches the site too. Tapping an episode opens the same two players
 * the web page does, rebuilt natively: a full-screen overlay for anything with
 * video (`VideoPlayer.native.tsx`), otherwise the circular audio card in a dark
 * modal (`PodcastAudioPlayer.tsx`). Visitors are never entitled, so premium
 * episodes play 30 seconds and then show the paywall. If a video can't load yet,
 * the page falls back to the episode's audio, exactly as the site does.
 *
 * This player is separate from the members' player on purpose. This route sits in
 * the signed-out guard group and the members' player lives in the signed-in one,
 * so the two can never be mounted together — and signing in unmounts this page,
 * which stops its audio.
 */

type FilterKey = "free" | "premium" | "audio" | "video";
type SortKey = "newest" | "oldest" | "longest" | "title";

/** An episode carries a video track when it is video-typed or has a video playback id. */
const hasVideo = (e: Episode) => e.content_type === "Video" || !!e.video_playback_id;

const predicates: Record<FilterKey, (e: Episode) => boolean> = {
  free: (e) => !e.premium,
  premium: (e) => !!e.premium,
  audio: (e) => !hasVideo(e),
  video: (e) => hasVideo(e),
};

// Faceted filtering: OR within a group, AND across groups. Selecting both chips
// in a group (e.g. Gratis + Premium) widens rather than emptying the results.
const ACCESS_KEYS: FilterKey[] = ["free", "premium"];
const FORMAT_KEYS: FilterKey[] = ["audio", "video"];

const FILTER_GROUPS: { title: string; chips: { key: FilterKey; label: string }[] }[] = [
  {
    title: "Adgang",
    chips: [
      { key: "free", label: "Gratis" },
      { key: "premium", label: "Medlemsindhold" },
    ],
  },
  {
    title: "Format",
    chips: [
      { key: "audio", label: "Kun lyd" },
      { key: "video", label: "Kun video" },
    ],
  },
];

const SORTS: { key: SortKey; label: string }[] = [
  { key: "newest", label: "Nyeste først" },
  { key: "oldest", label: "Ældste først" },
  { key: "longest", label: "Længste" },
  { key: "title", label: "Titel (A–Å)" },
];

const sorters: Record<SortKey, (a: Episode, b: Episode) => number> = {
  newest: (a, b) => +new Date(b.created_at) - +new Date(a.created_at),
  oldest: (a, b) => +new Date(a.created_at) - +new Date(b.created_at),
  longest: (a, b) => (b.duration || 0) - (a.duration || 0),
  title: (a, b) => (a.title || "").localeCompare(b.title || "", "da"),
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

const CATEGORY_FALLBACK = "/images/app/pls-hosts.png";

/* linear-gradient(to top, rgba(13,0,19,0.92) 0%, rgba(13,0,19,0.15) 55%, rgba(13,0,19,0.1) 100%) */
/* This row is the site's `gap: 16`, `flex-basis: 200`, `flex-grow: 1`, 16:10.
   The tiles need an explicit size natively: all of a tile's children are
   absolutely positioned, so there is no content to give it height, and Yoga will
   not derive one from `aspectRatio` while flex is still resolving the width —
   the row collapses to its 2px borders. This reproduces the same wrap, including
   items on a short last row growing to fill it, as flex-grow does. */
const TILE_GAP = 16;
const TILE_BASIS = 200;
const TILE_RATIO = 16 / 10;

const tileLayout = (available: number, count: number) => {
  const columns = Math.max(1, Math.floor((available + TILE_GAP) / (TILE_BASIS + TILE_GAP)));
  return (index: number) => {
    const rowStart = Math.floor(index / columns) * columns;
    const inRow = Math.min(columns, count - rowStart);
    const width = (available - TILE_GAP * (inRow - 1)) / inRow;
    return { width, height: width / TILE_RATIO };
  };
};

const TILE_SCRIM: readonly [string, string, ...string[]] = ["rgba(13,0,19,0.92)", "rgba(13,0,19,0.15)", "rgba(13,0,19,0.1)"];
const TILE_SCRIM_LOCATIONS: readonly [number, number, ...number[]] = [0, 0.55, 1];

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
      )}
    </View>
  );
};

export default function PodcastsPage() {
  const { width } = useWindowDimensions();
  const { data, isLoading, isError, refetch } = usePublicEpisodes();
  const { data: categories = [] } = usePodcastCategories();

  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Set<FilterKey>>(new Set());
  const [sort, setSort] = useState<SortKey>("newest");
  const [category, setCategory] = useState<Category | null>(null);

  const episodes = useMemo(() => data ?? [], [data]);
  const q = query.trim().toLowerCase();

  /* Public visitors are never entitled: premium plays the 30s preview, then the
     paywall. Same state shape as the web page. */
  const [playingEpisode, setPlayingEpisode] = useState<Episode | null>(null);
  /* A video that can't load yet (Mux still processing) falls back to its audio
     track instead of leaving the visitor on a dead overlay. */
  const [videoFellBackToAudio, setVideoFellBackToAudio] = useState(false);

  /* Opens the public player SCREEN rather than a modal over the list — the same
     shape the signed-in player has, and a real route the back button returns
     from. The modal path below is kept but nothing reaches it any more. */
  const openEpisode = (e: Episode) => {
    router.push({ pathname: "/player/[id]", params: { id: String(e.id) } });
  };

  /* Arriving from a tap on the landing page's episode strip: `?episode=<id>`
     opens that episode as soon as the list has loaded, so the visitor lands on
     the thing they tapped rather than on a list. Runs once — `openedParamRef`
     stops it reopening the player after the visitor closes it. */
  const { episode: episodeParam } = useLocalSearchParams<{ episode?: string }>();
  const openedParamRef = useRef(false);

  useEffect(() => {
    if (openedParamRef.current || !episodeParam || !data?.length) return;
    const match = data.find((e) => String(e.id) === String(episodeParam));
    if (!match) return;
    openedParamRef.current = true;
    router.replace({ pathname: "/player/[id]", params: { id: String(match.id) } });
  }, [episodeParam, data]);
  const closePlayer = () => {
    setPlayingEpisode(null);
    setVideoFellBackToAudio(false);
  };
  /* IAP disabled: there is no paywall to send anyone to, so this is a no-op.
     `PodcastAudioPlayer` still calls it when a preview ends.
     Was: `closePlayer(); router.push("/priser");` */
  const upgrade = () => {};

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

  /* `catWrap` pads the row by 40 on each side. */
  const tileSize = tileLayout(width - 80, tiles.length);

  // Category tile → faceted filters → search → sort (newest first by default).
  const results = useMemo(() => {
    const filtered = episodes.filter(
      (e) => (!category || e.collection === category) && matchesFilters(e, selected) && (!q || matchesQuery(e, q)),
    );
    return [...filtered].sort(sorters[sort]);
  }, [episodes, category, selected, q, sort]);

  const activeCat = categories.find((c) => c.id === category);
  const heading = activeCat ? activeCat.name.toUpperCase() : "ALLE AFSNIT";

  // Default browse view (no category / filters / search / custom sort): surface the
  // members' premium episodes first, then the latest free episodes. Any active
  // control collapses back to the single faceted grid so the user's choice wins.
  const isBrowsing = !category && selected.size === 0 && !q && sort === "newest";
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
          <View style={styles.catRow}>
            {tiles.map((t, i) => {
              const active = category === t.key;
              return (
                <Pressable
                  key={t.key}
                  onPress={() => setCategory(active ? null : t.key)}
                  style={[styles.catTile, tileSize(i), active && styles.catTileActive]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                >
                  <Image source={{ uri: webAsset(t.image) }} style={styles.catImg} resizeMode="cover" />
                  <LinearGradient
                    colors={TILE_SCRIM}
                    locations={TILE_SCRIM_LOCATIONS}
                    start={{ x: 0.5, y: 1 }}
                    end={{ x: 0.5, y: 0 }}
                    style={styles.catOverlay}
                  />
                  <View style={styles.catLabelWrap}>
                    <Text style={styles.catLabel}>{t.label}</Text>
                    <Text style={styles.catCount}>{t.count} afsnit</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.searchWrap}>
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
              <ContentGridSection items={premiumItems} isLoading={isLoading} heading="MEDLEMSINDHOLD" emptyText="" onItemPress={openEpisode} />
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

      {/* Keyed by episode so opening another one starts clean rather than
          inheriting the previous one's position, speed and preview state. */}
      {playingEpisode &&
        (hasVideo(playingEpisode) && !videoFellBackToAudio ? (
          <VideoPlayer
            key={`video-${playingEpisode.id}`}
            episode={playingEpisode}
            onClose={closePlayer}
            entitled={false}
            onError={() => {
              if (playingEpisode.playback_id) setVideoFellBackToAudio(true);
            }}
          />
        ) : (
          /* Full-screen, matching the signed-in player: the same radial ground,
             the same "AFSPILLER NU" top bar with a gold close, and the disc
             centred in the space below. It used to be a small card floating on
             a dimmed list, which is why the two players looked unrelated. */
          <Modal visible animationType="slide" statusBarTranslucent onRequestClose={closePlayer}>
            <View style={styles.audioOverlay}>
              <PlayerBackdrop />

              <View style={styles.audioTopBar}>
                <Text style={styles.audioNowPlaying}>AFSPILLER NU</Text>
                <Pressable style={styles.audioClose} onPress={closePlayer} accessibilityRole="button" accessibilityLabel="Luk afspiller">
                  <IconX size={18} color="#0E0A16" />
                </Pressable>
              </View>

              <View style={styles.audioBody}>
                {videoFellBackToAudio && <Text style={styles.fallbackNote}>Videoen bliver stadig behandlet — vi afspiller lyden så længe.</Text>}
                <PodcastAudioPlayer key={`audio-${playingEpisode.id}`} episode={playingEpisode} entitled={false} onUpgrade={upgrade} />
              </View>
            </View>
          </Modal>
        ))}
    </>
  );
}

const styles = StyleSheet.create({
  // ── Player modal (audio) — values from oplev-podcasts.web.tsx ──────────────
  /* Mirrors the signed-in player's anatomy: ground, top bar, centred body. */
  audioOverlay: {
    flex: 1,
    backgroundColor: "#0E0A16",
  },
  audioTopBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 8,
  },
  audioNowPlaying: {
    fontFamily: "InterBold",
    fontSize: 11,
    letterSpacing: 1.6,
    color: "rgba(250,249,251,0.55)",
  },
  /* The gold circle from the signed-in player's top bar, not a grey chip on a
     card corner. */
  audioClose: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F2C94C",
    alignItems: "center",
    justifyContent: "center",
  },
  audioBody: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  fallbackNote: {
    fontFamily: "Inter",
    fontSize: 13,
    lineHeight: 19,
    color: "#FBBF24",
    textAlign: "center",
    marginBottom: 14,
    paddingHorizontal: 8,
  },

  // ── Error state ────────────────────────────────────────────────────────────
  errorWrap: {
    backgroundColor: "#0D0013",
    paddingVertical: 72,
    paddingHorizontal: 24,
    alignItems: "center",
  },
  errorInner: {
    alignItems: "center",
    gap: 10,
    maxWidth: 420,
  },
  errorTitle: {
    fontFamily: "Anton",
    fontSize: 22,
    color: "#FAF9FB",
    letterSpacing: 0.3,
    textAlign: "center",
  },
  errorText: {
    fontFamily: "Inter",
    fontSize: 14,
    lineHeight: 20,
    color: "rgba(250,249,251,0.6)",
    textAlign: "center",
  },
  retryBtn: {
    marginTop: 8,
    backgroundColor: "#D0AE55",
    borderRadius: 999,
    paddingVertical: 12,
    paddingHorizontal: 26,
  },
  retryBtnText: {
    fontFamily: "InterBold",
    fontSize: 13,
    letterSpacing: 0.8,
    color: "#0D0013",
    textTransform: "uppercase",
  },

  // ── Category tiles ─────────────────────────────────────────────────────────
  catWrap: {
    backgroundColor: "#0D0013",
    paddingTop: 40,
    /* 24 (section) + 16 (the web file's inner column gutter, which its `_web`
       block applies at phone width too). Stated as one value here because native
       has no centred inner column to hang it on. */
    paddingHorizontal: 40,
  },
  catRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
  },
  /* Width and height come from `tileLayout` — see the note at the top. */
  catTile: {
    borderRadius: 12,
    overflow: "hidden",
    position: "relative",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.08)",
  },
  catTileActive: {
    borderColor: "#D0AE55",
  },
  catImg: {
    ...StyleSheet.absoluteFillObject,
  },
  catOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  catLabelWrap: {
    position: "absolute",
    left: 14,
    right: 14,
    bottom: 12,
  },
  catLabel: {
    fontFamily: "Anton",
    fontSize: 18,
    color: "#FAF9FB",
    letterSpacing: 0.3,
  },
  catCount: {
    fontFamily: "InterSemiBold",
    fontSize: 10,
    color: "#D0AE55",
    letterSpacing: 0.5,
    marginTop: 2,
    textTransform: "uppercase",
  },

  // ── Search + filters ───────────────────────────────────────────────────────
  searchWrap: {
    backgroundColor: "#0D0013",
    paddingTop: 40,
    /* 24 (section) + 16 (the web file's inner column gutter, which its `_web`
       block applies at phone width too). Stated as one value here because native
       has no centred inner column to hang it on. */
    paddingHorizontal: 40,
  },
  topControls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 12,
    // Own stacking context above the filter row + grid, so the open sort menu
    // (anchored inside this row) paints over them instead of behind.
    position: "relative",
    zIndex: 100,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#130019",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    borderRadius: 8,
    paddingHorizontal: 14,
    height: 48,
    flex: 1,
    minWidth: 240,
    maxWidth: 460,
  },
  searchInput: {
    flex: 1,
    fontFamily: "Inter",
    fontSize: 15,
    color: "#FAF9FB",
    height: "100%",
  },
  sortWrap: {
    position: "relative",
    zIndex: 1000,
  },
  sortBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 48,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    backgroundColor: "#130019",
  },
  sortBtnText: {
    fontFamily: "InterSemiBold",
    fontSize: 13,
    color: "#FAF9FB",
  },
  sortMenu: {
    position: "absolute",
    top: 54,
    right: 0,
    minWidth: 200,
    backgroundColor: "#160020",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    borderRadius: 10,
    paddingVertical: 6,
    zIndex: 50,
  },
  sortItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  sortItemText: {
    fontFamily: "Inter",
    fontSize: 14,
    color: "rgba(250,249,251,0.6)",
  },
  sortItemTextActive: {
    fontFamily: "InterSemiBold",
    color: "#FAF9FB",
  },
  filterRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
    marginTop: 16,
  },
  filterGroup: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
  },
  groupDivider: {
    width: 1,
    height: 20,
    backgroundColor: "rgba(255,255,255,0.12)",
    marginHorizontal: 4,
  },
  chip: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
    borderRadius: 999,
    paddingHorizontal: 16,
    height: 36,
    justifyContent: "center",
    backgroundColor: "#130019",
  },
  chipActive: {
    backgroundColor: "#FAF9FB",
    borderColor: "#FAF9FB",
  },
  chipText: {
    fontFamily: "InterSemiBold",
    fontSize: 12,
    letterSpacing: 0.4,
    color: "rgba(250,249,251,0.7)",
  },
  chipTextActive: {
    color: "#0D0013",
  },
  clearChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 999,
  },
  clearChipText: {
    fontFamily: "InterSemiBold",
    fontSize: 12,
    letterSpacing: 0.4,
    color: "rgba(250,249,251,0.7)",
  },
});
