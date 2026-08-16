import { useEffect, useMemo, useState } from "react";
import { useContent } from "@/api/content";
import { usePodcastCategories } from "@/api/podcastCategories";
import { useUserProfile } from "@/api/profile";
import { hasVideo } from "@/components/mediaPlayer/videoOverlay/videoOverlay";
import { Collection, Episode, TimelineContent } from "@/types/Content";
import { router } from "expo-router";
import { formatTime } from "@/utils/formatTime";
import { IconArrowsSort, IconCheck, IconChevronDown, IconCrown, IconLock, IconPlayerPlayFilled, IconSearch, IconX } from "@tabler/icons-react-native";
// eslint-disable-next-line no-restricted-imports -- matches sibling web dashboard screens (index.web.tsx) which use RN Text directly.
import { Image, Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.08)";

// Same item-shape helpers as the home dashboard (index.web.tsx) — duplicated
// rather than shared since each file's TimelineContent handling is tiny.
const isEpisode = (item: TimelineContent): item is Episode => "playback_id" in item && !("episodes" in item);
const isCollection = (item: TimelineContent): item is Collection => "episodes" in item;

// Small, downsized JPG (not a full-res PNG): the rows show a ~64px thumbnail, so a
// 320px JPG is plenty and keeps decoded-image memory low. Decoding dozens of
// full-res PNGs at once was crashing iOS Safari (out of memory).
const muxThumb = (id: string) => `https://image.mux.com/${id}/thumbnail.jpg?time=0&width=320`;

const getThumbnail = (item: Episode | Collection): string => {
  if (isCollection(item)) {
    const ep = item.episodes[0];
    if (!ep) return "";
    return (ep.image ?? muxThumb(ep.playback_id)) as string;
  }
  return (item.image ?? muxThumb(item.playback_id)) as string;
};

// Only render a page of rows at a time: with no virtualization, rendering every
// episode decoded every thumbnail up front, which OOM-crashed iOS Safari.
const PAGE_SIZE = 12;

const getTitle = (item: Episode | Collection): string => (isCollection(item) ? (item.data.name ?? "") : (item.title ?? ""));
const getFormattedDuration = (item: Episode | Collection): string | null => (isCollection(item) ? null : formatTime(item.duration));
const getIsPremium = (item: Episode | Collection): boolean => (isCollection(item) ? item.episodes.some((e) => e.premium) : item.premium);

const getDate = (item: Episode | Collection): string | null => {
  const iso = isCollection(item) ? item.episodes[0]?.created_at : item.created_at;
  if (!iso) return null;
  return new Date(iso).toLocaleDateString("da-DK", { day: "numeric", month: "short", year: "numeric" });
};

// ── Filtering / sorting (ported from the public oplev-podcasts page) ──────────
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

const SortMenu = ({ value, onChange }: { value: SortKey; onChange: (v: SortKey) => void }) => {
  const [open, setOpen] = useState(false);
  const current = SORTS.find((s) => s.key === value);
  const { width } = useWindowDimensions();
  // Below this width the search box + sort can't share a row: the sort drops to its
  // own full-width row. Anchor the menu across that full row (left:0/right:0) so its
  // labels never clip off the left edge (the old right:0 pushed it off-screen).
  const stacked = width < 560;

  return (
    <View style={[styles.sortWrap, stacked && styles.sortWrapMobile]}>
      <Pressable style={[styles.sortBtn, stacked && styles.sortBtnMobile]} onPress={() => setOpen((o) => !o)}>
        <IconArrowsSort size={15} color={GRAY} />
        <Text style={styles.sortBtnText}>{current?.label}</Text>
        <IconChevronDown size={14} color={GRAY} style={stacked ? styles.sortChevronMobile : undefined} />
      </Pressable>

      {open && (
        <>
          {/* Full-viewport backdrop closes the menu on any outside click.
              Reliable on RN-Web (unlike a document listener + ref.contains,
              which mis-reported the ref as an ancestor of the portaled menu). */}
          <Pressable style={styles.sortBackdrop} onPress={() => setOpen(false)} />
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
        </>
      )}
    </View>
  );
};

const EpisodeCard = ({
  item,
  onPlay,
  isMember,
}: {
  item: Episode | Collection;
  onPlay: (item: Episode | Collection) => void;
  isMember: boolean;
}) => {
  const [hover, setHover] = useState(false);
  const thumb = getThumbnail(item);
  const dur = getFormattedDuration(item);
  const premium = getIsPremium(item);
  const date = getDate(item);
  const locked = premium && !isMember;

  return (
    <Pressable
      style={[styles.card, hover && styles.cardHover]}
      onPress={() => onPlay(item)}
      onHoverIn={() => setHover(true)}
      onHoverOut={() => setHover(false)}
    >
      <View style={styles.cardImageWrap}>
        {!!thumb && <Image source={{ uri: thumb }} style={styles.cardImage} resizeMode="cover" />}
        {premium && (
          <View style={styles.premiumBadge}>
            <IconCrown size={12} color={DARK} />
            <Text style={styles.premiumBadgeText}>MEDLEMSINDHOLD</Text>
          </View>
        )}
        {locked && (
          <View style={styles.lockBadge}>
            <IconLock size={13} color={GOLD} />
          </View>
        )}
        {!!dur && (
          <View style={styles.durationPill}>
            <Text style={styles.durationPillText}>{dur}</Text>
          </View>
        )}
        <View style={[styles.cardPlay, (hover || locked) && styles.cardPlayHover]}>
          <IconPlayerPlayFilled size={13} color="#0E0A16" />
        </View>
      </View>
      <View style={styles.cardBody}>
        <Text style={styles.cardTitle} numberOfLines={1}>
          {getTitle(item)}
        </Text>
        {!!date && <Text style={styles.cardMeta}>{date}</Text>}
      </View>
    </Pressable>
  );
};

export default function PodcastsPage() {
  const { data: rawItems = [], isLoading } = useContent();
  const { data: profile } = useUserProfile();
  const { data: categories = [] } = usePodcastCategories();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  const isMember = !!profile?.is_member || !!profile?.is_legacy_member;

  // Show individual episodes (not collections). A collection card would badge as
  // premium yet play its newest — currently free — episode, so a non-member heard
  // premium content "in full". Flattening means each card carries its own premium
  // flag: premium episodes render locked and hit the 30s preview cap on play.
  const episodes = useMemo(() => {
    const flat: Episode[] = [];
    const seen = new Set<number>();
    for (const item of rawItems) {
      if (isCollection(item)) {
        for (const ep of item.episodes) if (!seen.has(ep.id)) (seen.add(ep.id), flat.push(ep));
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

  // Category tile → faceted filters → search → sort.
  const results = useMemo(() => {
    const filtered = episodes.filter(
      (e) => (!category || e.collection === category) && matchesFilters(e, selected) && (!q || matchesQuery(e, q)),
    );
    return [...filtered].sort(sorters[sort]);
  }, [episodes, category, selected, q, sort]);

  // Any filter/search/sort change resets pagination back to the first page.
  useEffect(() => setVisible(PAGE_SIZE), [category, selected, q, sort]);

  // Open the dedicated episode page (audio + video play inline there).
  const handlePlay = (item: Episode | Collection) => {
    const episode = isEpisode(item) ? item : item.episodes[0];
    if (episode) router.push(`/episode/${episode.id}` as any);
  };

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
      <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
        <Text style={styles.breadcrumb}>PROFIL / PODCASTS</Text>
        <Text style={styles.h1}>Podcasts</Text>
        <Text style={styles.subtitle}>Alle afsnit af PL Showet — analyser, transferrygter og snak fra klublivet.</Text>

        {/* Category tiles */}
        <View style={styles.catRow}>
          {tiles.map((t) => {
            const active = category === t.key;
            return (
              <Pressable
                key={t.key}
                onPress={() => setCategory(active ? null : t.key)}
                style={[styles.catTile, active && styles.catTileActive]}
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
    _web: {
      maxWidth: 1240,
      marginHorizontal: "auto" as any,
      width: "100%",
      paddingHorizontal: 40,
      paddingTop: 32,
    },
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
    _web: { cursor: "pointer" as any },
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
  catTile: {
    // flexBasis 150 → phones show a compact 2-up grid; with only four tiles they
    // still sit on one row on desktop (flexGrow stretches them to fill).
    flexGrow: 1,
    flexBasis: 150,
    minWidth: 140,
    aspectRatio: 16 / 9,
    borderRadius: 12,
    overflow: "hidden",
    position: "relative",
    borderWidth: 2,
    borderColor: BORDER,
    _web: { cursor: "pointer" as any },
  },
  catTileActive: {
    borderColor: GOLD,
  },
  catImg: {
    ...StyleSheet.absoluteFillObject,
    width: "100%",
    height: "100%",
  },
  catOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(14,10,22,0.45)",
    _web: {
      background: "linear-gradient(to top, rgba(14,10,22,0.94) 0%, rgba(14,10,22,0.2) 55%, rgba(14,10,22,0.12) 100%)" as any,
    },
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
    // Own stacking context above the filter row + grid, so the open sort menu
    // (anchored inside this row) paints over them instead of behind.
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
    _web: { outlineStyle: "none" as any },
  },
  sortWrap: {
    position: "relative",
    // Lift the whole control (and its menu/backdrop children) above the grid,
    // which otherwise paints over the lower sort options.
    zIndex: 1000,
  },
  // Phones: the sort control owns a full-width row of its own (below the search).
  sortWrapMobile: {
    width: "100%",
  },
  sortBackdrop: {
    _web: { position: "fixed" as any },
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 40,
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
    _web: { cursor: "pointer" as any },
  },
  // Full-width on phones: icon + label hug the left, chevron pinned to the right.
  sortBtnMobile: {
    width: "100%",
    justifyContent: "flex-start",
  },
  sortChevronMobile: {
    marginLeft: "auto" as any,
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
    _web: { boxShadow: "0 12px 32px rgba(0,0,0,0.5)" as any },
  },
  // Desktop: anchor to the button's right edge (button sits at the row's right).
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
    _web: { cursor: "pointer" as any },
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
    _web: { cursor: "pointer" as any },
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
    _web: { cursor: "pointer" as any },
  },
  clearChipText: {
    fontFamily: "InterSemiBold",
    fontSize: 12,
    letterSpacing: 0.4,
    color: GRAY,
  },

  // ── Grid ─────────────────────────────────────────────────
  // Mobile-first: single stretched column (cards fill the width). Desktop
  // switches to an auto-fill CSS grid. The old base used flex-wrap with no card
  // width, so each card shrank to its title's intrinsic width — inconsistent,
  // some tiny.
  grid: {
    flexDirection: "column",
    gap: 16,
  },
  gridDesktop: {
    _web: {
      display: "grid" as any,
      gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))" as any,
      gap: 24,
    },
  },

  // ── Card ─────────────────────────────────────────────────
  card: {
    backgroundColor: PANEL,
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "transparent",
    _web: {
      cursor: "pointer" as any,
      transition: "border-color 0.2s ease" as any,
    },
  },
  cardHover: {
    borderColor: GOLD,
  },
  cardImageWrap: {
    position: "relative",
    overflow: "hidden",
    // Web drives height from the 16:10 aspect ratio so full-width mobile cards and
    // narrower desktop grid cells both stay proportional; native keeps a fixed height.
    _web: { aspectRatio: "16/10" as any, height: "auto" as any, width: "100%" as any },
    height: 150,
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
    boxShadow: "0 2px 8px rgba(0,0,0,0.35)",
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
    opacity: 0,
    _web: { transition: "opacity 0.2s ease, transform 0.2s ease" as any },
  },
  cardPlayHover: {
    opacity: 1,
    _web: { transform: "scale(1.1)" as any },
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
