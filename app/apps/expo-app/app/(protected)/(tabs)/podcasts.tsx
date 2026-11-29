import { useEffect, useMemo, useState } from "react";
// eslint-disable-next-line no-restricted-imports -- mirrors the web Podcasts screen, which styles RN primitives directly.
import { Image, Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { LinearGradient } from "expo-linear-gradient";
import { IconArrowsSort, IconCheck, IconChevronDown, IconCrown, IconPlayerPlayFilled, IconSearch, IconX } from "@tabler/icons-react-native";
import { useContent } from "@/api/content";
import { usePodcastCategories } from "@/api/podcastCategories";
import { useIsMember } from "@/utils/useUserProfile";
import { useMediaPlayer } from "@/components/mediaPlayer/useMediaPlayer";
import { hasVideo } from "@/components/mediaPlayer/videoOverlay/videoOverlay";
import { Collection, Episode, TimelineContent } from "@/types/Content";
import { formatTime } from "@/utils/formatTime";
import { webAsset } from "@/utils/webAsset";
import { episodeImage } from "@/utils/muxImage";

/**
 * Native twin of `podcasts.web.tsx` — the signed-in podcast library: category
 * tiles, search, sort, faceted filters, then a paged card grid.
 *
 * Four things had to be re-expressed rather than copied, all because the web
 * file states them in `_web` blocks (which never reach native) or relies on a
 * pointer:
 *
 *   • The category tile scrim is a CSS `linear-gradient`; here it is the same
 *     three stops drawn with `expo-linear-gradient`.
 *   • The card image's `height: 150` is overridden on web by an `aspectRatio`
 *     block that is not breakpoint-scoped, so the site uses 16:10 on phones too.
 *   • The play button is revealed on hover or when locked. A phone never hovers,
 *     so only locked cards show it — the same thing the site's mobile view does.
 *   • The sort menu's outside-tap backdrop is `position: fixed`, which has no
 *     native equivalent, and a full-bleed backdrop drawn with negative insets
 *     would not receive touches on Android. The menu closes on select or on
 *     re-tapping the button instead, which behaves the same on both OSes.
 *   • The category tiles get an explicit width and height instead of the site's
 *     `flex-basis: 150; aspect-ratio: 16/9`. All three of a tile's children are
 *     absolutely positioned, so the tile has no content to give it height, and
 *     Yoga will not derive one from `aspectRatio` while the width is still being
 *     resolved by flex — the row collapsed to its 2px borders. `TILE_LAYOUT`
 *     below reproduces the same wrap and the same growth to fill a short last
 *     row, so the result is identical and correct on the first frame.
 */

const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.08)";

const isEpisode = (item: TimelineContent): item is Episode => "playback_id" in item && !("episodes" in item);
const isCollection = (item: TimelineContent): item is Collection => "episodes" in item;

// Small, downsized JPG (not a full-res PNG): the cards show a modest thumbnail,
// so a 320px JPG is plenty and keeps decoded-image memory low.
const getThumbnail = (item: Episode): string => episodeImage(item, { time: 0, width: 320 }) ?? "";

// Render a page of cards at a time — decoding every thumbnail up front is what
// the web file guards against, and the cost is the same here.
const PAGE_SIZE = 12;

const getDate = (item: Episode): string | null => {
  if (!item.created_at) return null;
  return new Date(item.created_at).toLocaleDateString("da-DK", { day: "numeric", month: "short", year: "numeric" });
};

// ── Filtering / sorting ──────────────────────────────────────
type FilterKey = "free" | "premium" | "audio" | "video";
type SortKey = "newest" | "oldest" | "longest" | "title";

const predicates: Record<FilterKey, (e: Episode) => boolean> = {
  free: (e) => !e.premium,
  premium: (e) => !!e.premium,
  audio: (e) => !hasVideo(e),
  video: (e) => hasVideo(e),
};

// Faceted filtering: OR within a group, AND across groups.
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

/* The site's tile row: `gap: 14`, `flex-basis: 150`, `flex-grow: 1`, 16:9. */
const TILE_GAP = 14;
const TILE_BASIS = 150;
const TILE_RATIO = 16 / 9;

/** Widths for a `flex-wrap` row of equally-basised, growing items. */
const tileLayout = (available: number, count: number) => {
  const columns = Math.max(1, Math.floor((available + TILE_GAP) / (TILE_BASIS + TILE_GAP)));
  return (index: number) => {
    // Items on a short final row grow to share the full width, as flex-grow does.
    const rowStart = Math.floor(index / columns) * columns;
    const inRow = Math.min(columns, count - rowStart);
    const width = (available - TILE_GAP * (inRow - 1)) / inRow;
    return { width, height: width / TILE_RATIO };
  };
};

/* linear-gradient(to top, rgba(14,10,22,0.94) 0%, rgba(14,10,22,0.2) 55%, rgba(14,10,22,0.12) 100%) */
const TILE_SCRIM: readonly [string, string, ...string[]] = ["rgba(14,10,22,0.94)", "rgba(14,10,22,0.2)", "rgba(14,10,22,0.12)"];
const TILE_SCRIM_LOCATIONS: readonly [number, number, ...number[]] = [0, 0.55, 1];

const SortMenu = ({ value, onChange }: { value: SortKey; onChange: (v: SortKey) => void }) => {
  const [open, setOpen] = useState(false);
  const current = SORTS.find((s) => s.key === value);
  const { width } = useWindowDimensions();
  // Below this width the search box and the sort control cannot share a row: the
  // sort drops to its own full-width row, and the menu spans it so labels never
  // clip off the edge.
  const stacked = width < 560;

  return (
    <View style={[styles.sortWrap, stacked && styles.sortWrapMobile]}>
      <Pressable style={[styles.sortBtn, stacked && styles.sortBtnMobile]} onPress={() => setOpen((o) => !o)}>
        <IconArrowsSort size={15} color={GRAY} />
        <Text style={styles.sortBtnText}>{current?.label}</Text>
        <IconChevronDown size={14} color={GRAY} style={stacked ? styles.sortChevronMobile : undefined} />
      </Pressable>

      {open && (
        <View style={[styles.sortMenu, stacked ? styles.sortMenuMobile : styles.sortMenuDesktop]}>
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
                {active && <IconCheck size={15} color={GOLD} />}
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
};

const EpisodeCard = ({ item, onPlay, isMember }: { item: Episode; onPlay: (item: Episode) => void; isMember: boolean }) => {
  const thumb = getThumbnail(item);
  const dur = formatTime(item.duration);
  const premium = item.premium;
  const date = getDate(item);
  const locked = premium && !isMember;

  return (
    <Pressable style={styles.card} onPress={() => onPlay(item)}>
      <View style={styles.cardImageWrap}>
        {!!thumb && <Image source={{ uri: thumb }} style={styles.cardImage} resizeMode="cover" />}
        {premium && (
          <View style={styles.premiumBadge}>
            <IconCrown size={12} color={DARK} />
            <Text style={styles.premiumBadgeText}>MEDLEMSINDHOLD</Text>
          </View>
        )}
        {/* Padlock removed — see the identical card on the home screen. It
            discouraged the tap on an episode everyone can preview; the lock now
            lives in the player, after the 30 seconds run out. */}
        {!!dur && (
          <View style={styles.durationPill}>
            <Text style={styles.durationPillText}>{dur}</Text>
          </View>
        )}
        {locked && (
          <View style={styles.cardPlay}>
            <IconPlayerPlayFilled size={13} color={DARK} />
          </View>
        )}
      </View>
      <View style={styles.cardBody}>
        <Text style={styles.cardTitle} numberOfLines={1}>
          {item.title}
        </Text>
        {!!date && <Text style={styles.cardMeta}>{date}</Text>}
      </View>
    </Pressable>
  );
};

export default function PodcastsScreen() {
  const { data: rawItems = [], isLoading } = useContent();
  const { data: categories = [] } = usePodcastCategories();
  const mediaPlayer = useMediaPlayer();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  // The shared check — a legacy (Frisbii) member has is_legacy_member=true but
  // is_member=false, so `!!profile?.is_member` alone reads them as free.
  const isMember = useIsMember();

  // Show individual episodes (not collections). A collection card would badge as
  // premium yet play its newest — often free — episode, so a non-member could
  // reach premium content "in full". Flattened, each card carries its own flag.
  const episodes = useMemo(() => {
    const flat: Episode[] = [];
    const seen = new Set<number>();
    for (const item of rawItems) {
      if (isCollection(item)) {
        for (const ep of item.episodes) {
          if (seen.has(ep.id)) continue;
          seen.add(ep.id);
          flat.push(ep);
        }
      } else if (isEpisode(item) && !seen.has(item.id)) {
        seen.add(item.id);
        flat.push(item);
      }
    }
    return flat.sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
  }, [rawItems]);

  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Set<FilterKey>>(new Set());
  const [sort, setSort] = useState<SortKey>("newest");
  const [category, setCategory] = useState<Category | null>(null);
  const [visible, setVisible] = useState(PAGE_SIZE);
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

  /* The tile row spans the page's inner column. */
  const tileSize = tileLayout(width - (isDesktop ? 40 : 20) * 2, tiles.length);

  // Category tile → faceted filters → search → sort.
  const results = useMemo(() => {
    const filtered = episodes.filter(
      (e) => (!category || e.collection === category) && matchesFilters(e, selected) && (!q || matchesQuery(e, q)),
    );
    return [...filtered].sort(sorters[sort]);
  }, [episodes, category, selected, q, sort]);

  // Any filter/search/sort change resets pagination back to the first page.
  useEffect(() => setVisible(PAGE_SIZE), [category, selected, q, sort]);

  /* Playback is unchanged: the episode goes straight to the dock, with the list
     it was played from queued behind it so the next one follows on. (The web
     routes to /episode/[id] instead, because its player is mounted globally;
     here the sheet lives in the signed-in shell, so leaving the shell would hide
     it.) */
  const handlePlay = (item: Episode) => mediaPlayer.load(item, { queue: results });

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent} showsVerticalScrollIndicator={false}>
      <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
        <Text style={styles.breadcrumb}>PROFIL / PODCASTS</Text>
        <Text style={styles.h1}>Podcasts</Text>
        <Text style={styles.subtitle}>Alle afsnit af PL Showet — analyser, transferrygter og snak fra klublivet.</Text>

        {/* Category tiles */}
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

        {/* Search + sort */}
        <View style={styles.topControls}>
          <View style={styles.searchBox}>
            <IconSearch size={18} color={GRAY} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Søg efter afsnit…"
              placeholderTextColor="rgba(156,163,175,0.7)"
              style={styles.searchInput}
              returnKeyType="search"
              autoCorrect={false}
            />
          </View>
          <SortMenu value={sort} onChange={setSort} />
        </View>

        {/* Filter chips */}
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
              <IconX size={13} color={GRAY} />
              <Text style={styles.clearChipText}>Ryd filtre</Text>
            </Pressable>
          )}
        </View>

        {isLoading ? (
          <View style={styles.loadingWrap} />
        ) : results.length === 0 ? (
          <Text style={styles.emptyText}>Ingen afsnit matcher dine filtre.</Text>
        ) : (
          <>
            <View style={[styles.grid, isDesktop && styles.gridDesktop]}>
              {results.slice(0, visible).map((ep) => (
                <EpisodeCard key={`ep-${ep.id}`} item={ep} onPlay={handlePlay} isMember={isMember} />
              ))}
            </View>
            {results.length > visible && (
              <Pressable style={styles.loadMoreBtn} onPress={() => setVisible((v) => v + PAGE_SIZE)}>
                <Text style={styles.loadMoreText}>Vis flere afsnit ({results.length - visible})</Text>
              </Pressable>
            )}
          </>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: DARK,
  },
  pageContent: {
    flexGrow: 1,
    paddingBottom: 80,
  },
  inner: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  innerDesktop: {
    paddingHorizontal: 40,
    paddingTop: 32,
  },
  breadcrumb: {
    fontFamily: "InterSemiBold",
    fontSize: 11,
    letterSpacing: 1.5,
    color: GOLD,
    marginBottom: 10,
  },
  h1: {
    fontFamily: "Anton",
    fontSize: 32,
    color: CLOUD,
    marginBottom: 10,
  },
  subtitle: {
    fontFamily: "Inter",
    fontSize: 14,
    color: GRAY,
    lineHeight: 22,
    marginBottom: 28,
    maxWidth: 560,
  },
  loadingWrap: {
    height: 200,
  },
  emptyText: {
    fontFamily: "Inter",
    fontSize: 14,
    color: GRAY,
    paddingVertical: 40,
  },
  loadMoreBtn: {
    alignSelf: "center",
    marginTop: 20,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: GOLD,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 22,
  },
  loadMoreText: {
    fontFamily: "InterSemiBold",
    fontSize: 13,
    color: GOLD,
  },

  // ── Category tiles ───────────────────────────────────────
  catRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 14,
    marginBottom: 28,
  },
  /* Width and height come from `tileLayout` — see the note at the top. */
  catTile: {
    borderRadius: 12,
    overflow: "hidden",
    position: "relative",
    borderWidth: 2,
    borderColor: BORDER,
  },
  catTileActive: {
    borderColor: GOLD,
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
    fontSize: 16,
    color: CLOUD,
    letterSpacing: 0.3,
  },
  catCount: {
    fontFamily: "InterSemiBold",
    fontSize: 10,
    color: GOLD,
    letterSpacing: 0.5,
    marginTop: 2,
    textTransform: "uppercase",
  },

  // ── Search + sort ────────────────────────────────────────
  topControls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 16,
    // Own stacking context above the filter row and grid, so the open sort menu
    // paints over them instead of behind. `zIndex` orders siblings on both
    // platforms under the New Architecture, so no Android `elevation` is needed
    // — and `elevation` would draw a shadow iOS does not have.
    position: "relative",
    zIndex: 100,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 10,
    paddingHorizontal: 14,
    height: 46,
    flex: 1,
    minWidth: 240,
    maxWidth: 460,
  },
  searchInput: {
    flex: 1,
    fontFamily: "Inter",
    fontSize: 15,
    color: CLOUD,
    height: "100%",
    // Android gives TextInput its own padding and extra font padding; zeroing
    // them is what makes the field sit identically on both OSes.
    padding: 0,
    includeFontPadding: false,
    textAlignVertical: "center",
  },
  sortWrap: {
    position: "relative",
    zIndex: 1000,
  },
  // Phones: the sort control owns a full-width row of its own (below the search).
  sortWrapMobile: {
    width: "100%",
  },
  sortBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 46,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: PANEL,
  },
  // Full-width on phones: icon + label hug the left, chevron pinned to the right.
  sortBtnMobile: {
    width: "100%",
    justifyContent: "flex-start",
  },
  sortChevronMobile: {
    marginLeft: "auto",
  },
  sortBtnText: {
    fontFamily: "InterSemiBold",
    fontSize: 13,
    color: CLOUD,
  },
  sortMenu: {
    position: "absolute",
    top: 52,
    minWidth: 200,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 10,
    paddingVertical: 6,
    zIndex: 50,
    /* The site's own drop shadow. `boxShadow` renders on both platforms under
       the New Architecture; the Android `elevation` this replaced drew a shadow
       there and nothing on iOS. */
    boxShadow: "0 12px 32px rgba(0,0,0,0.5)",
  },
  // Wide screens: anchor to the button's right edge.
  sortMenuDesktop: {
    right: 0,
  },
  // Phones: span the full-width sort row so option labels never clip off-screen.
  sortMenuMobile: {
    left: 0,
    right: 0,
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
    color: GRAY,
  },
  sortItemTextActive: {
    fontFamily: "InterSemiBold",
    color: CLOUD,
  },

  // ── Filter chips ─────────────────────────────────────────
  filterRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
    marginBottom: 28,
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
    backgroundColor: BORDER,
    marginHorizontal: 4,
  },
  chip: {
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 999,
    paddingHorizontal: 16,
    height: 34,
    justifyContent: "center",
    backgroundColor: PANEL,
  },
  chipActive: {
    backgroundColor: GOLD,
    borderColor: GOLD,
  },
  chipText: {
    fontFamily: "InterSemiBold",
    fontSize: 12,
    letterSpacing: 0.4,
    color: GRAY,
  },
  chipTextActive: {
    color: DARK,
  },
  clearChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 34,
    paddingHorizontal: 12,
    borderRadius: 999,
  },
  clearChipText: {
    fontFamily: "InterSemiBold",
    fontSize: 12,
    letterSpacing: 0.4,
    color: GRAY,
  },

  // ── Grid ─────────────────────────────────────────────────
  // Single stretched column so cards fill the width, as on the site's phone view.
  grid: {
    flexDirection: "column",
    gap: 16,
  },
  gridDesktop: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 24,
  },

  // ── Card ─────────────────────────────────────────────────
  card: {
    backgroundColor: PANEL,
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "transparent",
  },
  cardImageWrap: {
    position: "relative",
    overflow: "hidden",
    /* The web file declares `height: 150` and then overrides it in a `_web` block
       with `aspectRatio: 16/10; height: auto`. `_web` blocks are not
       breakpoint-scoped, so the browser uses the ratio at phone width too. */
    width: "100%",
    aspectRatio: 16 / 10,
  },
  cardImage: {
    width: "100%",
    height: "100%",
  },
  premiumBadge: {
    position: "absolute",
    top: 10,
    left: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: GOLD,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 6,
  },
  premiumBadgeText: {
    fontFamily: "Anton",
    fontSize: 10,
    color: DARK,
    letterSpacing: 0.7,
  },
  lockBadge: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "rgba(14,10,22,0.85)",
    borderWidth: 1,
    borderColor: "rgba(242,201,76,0.4)",
    alignItems: "center",
    justifyContent: "center",
  },
  durationPill: {
    position: "absolute",
    bottom: 10,
    right: 10,
    backgroundColor: "rgba(0,0,0,0.7)",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 4,
  },
  durationPillText: {
    fontFamily: "InterSemiBold",
    fontSize: 10,
    color: CLOUD,
  },
  cardPlay: {
    position: "absolute",
    bottom: 10,
    left: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: CLOUD,
    alignItems: "center",
    justifyContent: "center",
  },
  cardBody: {
    padding: 16,
  },
  cardTitle: {
    fontFamily: "InterSemiBold",
    fontSize: 15,
    color: CLOUD,
  },
  cardMeta: {
    fontFamily: "Inter",
    fontSize: 11,
    color: GRAY,
    marginTop: 4,
  },
});
