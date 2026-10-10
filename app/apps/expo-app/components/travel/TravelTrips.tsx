import { useEffect, useMemo, useState } from "react";
// eslint-disable-next-line no-restricted-imports -- web dashboard/landing screens use RN primitives directly.
import { Image, Linking, Pressable, Text, TextInput, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { LinearGradient } from "expo-linear-gradient";
import { IconLock, IconPlane, IconSearch, IconX } from "@tabler/icons-react-native";
import { TravelDeal, TravelLeague, useTravelDeals } from "@/api/travel";
import { useTravelClubBackgrounds } from "@/api/clubBackgrounds";
import { getClub } from "@/utils/getClub";
import { useSubscribe } from "@/services/subscription/useSubscribe";
import { track } from "@/tracking";
import { antonLineBox } from "@/utils/antonLineBox";
import { isWeb } from "@/utils/isIOS";

/**
 * Shared trips browser used by both the logged-in Rejser tab and the public
 * oplev-rejser landing page. Reads the trips API (`useTravelDeals`), renders
 * club-coloured cards (like the membership card) with a normal + member price,
 * and filters by league then by home team — the same UX as the podcast filters.
 * When the real trips API is wired, only `getTravelDeals` changes; this renders it.
 */

const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const GREEN = "#4ADE80";
const BORDER = "rgba(255,255,255,0.08)";

const TRAVEL_SENSE_URL = "https://www.travelsense.dk/flere-kampe-en-weekend/3948-pl-showet-grupperejse-everton-liverpool.html";

const openTravelSense = (url?: string | null) => {
  track("REJSER_OPEN_TRAVEL_SENSE", { url: url ?? TRAVEL_SENSE_URL });
  Linking.openURL(url ?? TRAVEL_SENSE_URL);
};

// Regular (non-member) booking: open with NO partner param AND no referrer, so
// Travel Sense gets zero partner signal — neither the `?partner=pl-showet` query
// nor the plshowet.dk referrer it could otherwise use to re-apply the member
// discount. Web uses window.open (noreferrer); native falls back to Linking.
const openRegularExternal = (url?: string | null) => {
  const target = url ?? "https://www.travelsense.dk/";
  track("REJSER_OPEN_TRAVEL_SENSE", { url: target, regular: true });
  if (typeof window !== "undefined" && typeof (window as any).open === "function") {
    (window as any).open(target, "_blank", "noopener,noreferrer");
    return;
  }
  Linking.openURL(target);
};

// The feed's `url` carries `?partner=pl-showet` — that's the member (discount)
// link. Strip the partner param for the regular, non-discounted booking link so
// only the member-price button applies the discount.
const regularUrl = (url?: string | null) => {
  if (!url) return url ?? undefined;
  try {
    const u = new URL(url);
    u.searchParams.delete("partner");
    return u.toString();
  } catch {
    return url.split("?")[0];
  }
};

const fmtPrice = (n?: number | null) => (n != null ? `${n.toLocaleString("da-DK")} kr.` : "—");

// Accent-insensitive fold for search ("Malmö" ↔ "malmo").
const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

const LEAGUES: { key: TravelLeague; label: string }[] = [
  { key: "premier-league", label: "Premier League" },
  { key: "championship", label: "Championship" },
  { key: "cups", label: "Cups" },
];

// ── Trip card — club-coloured, like the digital membership card ───────────────
const TripCard = ({
  trip,
  isMember,
  teamBg,
  onUpgrade,
}: {
  trip: TravelDeal;
  isMember: boolean;
  teamBg?: string;
  /** Free / logged-out users tapping the member price get the membership popup. */
  onUpgrade: () => void;
}) => {
  const [hovered, setHovered] = useState(false);
  const home = getClub(trip.homeTeam);
  const gradient = (home?.colors.background ?? ["#2D0539", "#1A0028"]) as [string, string, ...string[]];
  const fg = home?.colors.foreground ?? CLOUD;
  const hasDiscount = trip.normalPrice != null && trip.memberPrice != null && trip.memberPrice < trip.normalPrice;
  const discountPct = hasDiscount ? Math.round((1 - trip.memberPrice! / trip.normalPrice!) * 100) : null;
  const soldOut = !!trip.soldOut;
  const hasPrice = trip.normalPrice != null || trip.memberPrice != null;
  const priceValue = hasPrice ? `fra ${fmtPrice(trip.normalPrice ?? trip.memberPrice)}` : "Klik for info/forespørgsel";
  // Member price books the discount (partner) link; the regular price books the
  // plain Travel Sense link with no discount applied.
  const bookMember = () => {
    if (!soldOut) openTravelSense(trip.url);
  };
  const bookRegular = () => {
    // Regular price must NEVER carry the partner coupon — strip both the partner
    // query param and the referrer (see openRegularExternal).
    if (!soldOut) openRegularExternal(regularUrl(trip.url));
  };

  return (
    <View
      style={[styles.tripCard, hovered && styles.tripCardHover]}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      <View style={styles.tripTop}>
        <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFillObject} />
        {/* Admin-set per-team background (wide banner). A deal-specific image, if
            present, still wins by rendering on top. */}
        {!!teamBg && <Image source={{ uri: teamBg }} style={[StyleSheet.absoluteFillObject, styles.tripImg]} resizeMode="cover" />}
        {!!trip.image && <Image source={{ uri: trip.image }} style={[StyleSheet.absoluteFillObject, styles.tripImg]} resizeMode="cover" />}
        <LinearGradient
          colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.45)"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={StyleSheet.absoluteFillObject}
          pointerEvents="none"
        />

        <View style={styles.tripTopRow}>
          <View style={styles.leagueBadge}>
            <Text style={styles.leagueBadgeText}>{trip.competition ?? ""}</Text>
          </View>
          {soldOut && (
            <View style={styles.soldOutBadge}>
              <Text style={styles.soldOutBadgeText}>Udsolgt</Text>
            </View>
          )}
        </View>

        <View>
          <Text style={[styles.tripMatch, { color: fg }]} numberOfLines={2}>
            {trip.title}
          </Text>
          {!!(trip.stadium || trip.date) && (
            <Text style={[styles.tripMeta, { color: fg }]} numberOfLines={1}>
              {[trip.stadium, trip.date].filter(Boolean).join(" · ")}
            </Text>
          )}
        </View>
      </View>

      <View style={styles.tripFooter}>
        {hasDiscount && (
          <View style={styles.rabatRow}>
            <Text style={styles.rabatLabel}>MEDLEMSRABAT</Text>
            <View style={styles.rabatBadge}>
              <Text style={styles.rabatBadgeText}>{discountPct}%</Text>
            </View>
          </View>
        )}

        {soldOut ? (
          // Sold out: no booking, just the price for reference.
          <View style={[styles.priceBox, styles.normalBox, styles.soldOutBox]}>
            <Text style={styles.priceBoxLabel}>UDSOLGT</Text>
            <Text style={[styles.priceBoxValue, styles.lockedValue]}>{hasPrice ? priceValue : "—"}</Text>
          </View>
        ) : hasDiscount ? (
          <View style={styles.priceBoxes}>
            {isMember ? (
              // Paid members: member price books the discount (partner) link.
              <Pressable style={[styles.priceBox, styles.memberBox, styles.priceBoxClickable]} onPress={bookMember}>
                <Text style={styles.priceBoxLabel}>MEDLEMSPRIS</Text>
                <Text style={[styles.priceBoxValue, styles.memberValue]}>fra {fmtPrice(trip.memberPrice)}</Text>
              </Pressable>
            ) : (
              // Free / logged-out: tapping the locked member price opens the
              // membership popup (same as Rabatkoder), never the discount link.
              <Pressable
                style={[styles.priceBox, styles.memberBox, styles.memberBoxLocked, styles.priceBoxClickable]}
                onPress={onUpgrade}
                accessibilityRole="button"
                accessibilityLabel="Bliv medlem for at få medlemsprisen"
              >
                <View style={styles.lockChip} pointerEvents="none">
                  <IconLock size={13} color={GOLD} />
                </View>
                <Text style={[styles.priceBoxLabel, styles.lockedLabel]}>MEDLEMSPRIS</Text>
                <Text style={[styles.priceBoxValue, styles.lockedValue]}>fra {fmtPrice(trip.memberPrice)}</Text>
              </Pressable>
            )}
            {/* Regular price: plain Travel Sense link (no discount), bookable by all. */}
            <Pressable style={[styles.priceBox, styles.normalBox, styles.priceBoxClickable]} onPress={bookRegular}>
              <Text style={styles.priceBoxLabel}>ALM. PRIS</Text>
              <Text style={styles.priceBoxValue}>fra {fmtPrice(trip.normalPrice)}</Text>
            </Pressable>
          </View>
        ) : (
          // No member discount set for this match — one regular price for all.
          <Pressable style={[styles.priceBox, styles.normalBox, styles.priceBoxClickable]} onPress={bookRegular}>
            <Text style={styles.priceBoxLabel}>PRIS</Text>
            <Text style={styles.priceBoxValue}>{priceValue}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
};

const Chip = ({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) => (
  <Pressable style={[styles.chip, active && styles.chipActive]} onPress={onPress}>
    <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
  </Pressable>
);

const PAGE_SIZE = 12;

export const TravelTrips = ({
  isMember,
  isDesktop = true,
  onUpgrade: onUpgradeProp,
}: {
  isMember: boolean;
  isDesktop?: boolean;
  /**
   * What tapping a locked member price does for free / logged-out users. Defaults
   * to the in-app subscribe flow (logged-in Rejser tab); the public landing page
   * passes its own handler to send visitors to the pricing page instead.
   */
  onUpgrade?: () => void;
}) => {
  const { data: allDeals = [], isLoading } = useTravelDeals();
  const { data: teamBgs = {} } = useTravelClubBackgrounds();

  /**
   * In the app, hide any trip the feed has no price for.
   *
   * Those rows render a single PRIS box reading "Klik for info/forespørgsel"
   * (see `hasPrice` below) where every other card shows a figure — so a list
   * mixing them looks broken rather than informative, and the card promises an
   * enquiry flow the app does not have.
   *
   * Filtered at the source rather than at render, so the league and team chips,
   * the "N rejser" count and the pagination all agree with what is on screen.
   * Same test as `hasPrice`, so a card can never be shown without a price or
   * hidden with one.
   *
   * Web is left exactly as it was: this component is shared with plshowet.dk —
   * `rejser/index.web.tsx` and `oplev-rejser.web.tsx` both render it — and the
   * site is deliberately out of scope.
   */
  const deals = useMemo(() => (isWeb ? allDeals : allDeals.filter((d) => d.normalPrice != null || d.memberPrice != null)), [allDeals]);
  const [league, setLeague] = useState<TravelLeague | null>(null);
  const [team, setTeam] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const subscribe = useSubscribe();
  // Free / logged-out users tapping a locked member price get the membership popup
  // (or, on the public landing page, a redirect to the pricing page — see prop).
  const onUpgrade = onUpgradeProp ?? (() => subscribe({ source: "rejser_member_price" }));

  const teams = useMemo(() => {
    const codes = Array.from(new Set(deals.filter((d) => !league || d.league === league).map((d) => d.homeTeam)));
    return codes.map((code) => ({ code, name: getClub(code)?.name ?? code })).sort((a, b) => a.name.localeCompare(b.name, "da"));
  }, [deals, league]);

  const results = useMemo(() => {
    // Token-AND search: every typed word must appear somewhere in the match, in
    // any order. Robust to the feed's "Liverpool FC - Arsenal" spellings, so
    // "liverpool arsenal" still matches.
    const tokens = fold(query)
      .split(/[^a-z0-9]+/)
      .filter(Boolean);
    return deals.filter((d) => {
      if (league && d.league !== league) return false;
      if (team && d.homeTeam !== team) return false;
      if (!tokens.length) return true;
      const hay = fold(`${d.title} ${d.opponent ?? ""} ${getClub(d.homeTeam)?.name ?? ""}`);
      return tokens.every((t) => hay.includes(t));
    });
  }, [deals, league, team, query]);

  // Any filter/search change resets pagination to the first page.
  useEffect(() => setVisible(PAGE_SIZE), [league, team, query]);

  const shown = results.slice(0, visible);
  const hasFilters = !!league || !!team || !!query.trim();
  const clear = () => {
    setLeague(null);
    setTeam(null);
    setQuery("");
  };

  return (
    <View>
      {/* Search */}
      <View style={styles.searchWrap}>
        <IconSearch size={16} color={GRAY} />
        <TextInput
          style={styles.searchInput}
          placeholder="Søg efter hold eller kamp…"
          placeholderTextColor={GRAY}
          value={query}
          onChangeText={setQuery}
          returnKeyType="search"
          autoCorrect={false}
        />
        {!!query && (
          <Pressable onPress={() => setQuery("")} hitSlop={8} accessibilityLabel="Ryd søgning">
            <IconX size={15} color={GRAY} />
          </Pressable>
        )}
      </View>

      {/* League filter */}
      <View style={styles.filterRow}>
        <Chip label="Alle ligaer" active={!league} onPress={clear} />
        {LEAGUES.map((l) => (
          <Chip
            key={l.key}
            label={l.label}
            active={league === l.key}
            onPress={() => {
              setLeague(l.key);
              setTeam(null);
            }}
          />
        ))}
      </View>

      {/* Team filter */}
      {teams.length > 1 && (
        <View style={styles.filterRow}>
          <Chip label="Alle hold" active={!team} onPress={() => setTeam(null)} />
          {teams.map((t) => (
            <Chip key={t.code} label={t.name} active={team === t.code} onPress={() => setTeam(team === t.code ? null : t.code)} />
          ))}
          {hasFilters && (
            <Pressable style={styles.clearChip} onPress={clear}>
              <IconX size={13} color={GRAY} />
              <Text style={styles.clearChipText}>Ryd filtre</Text>
            </Pressable>
          )}
        </View>
      )}

      {/* Trips grid */}
      {isLoading ? (
        <View style={styles.loadingCard}>
          <Text style={styles.loadingText}>Henter rejser…</Text>
        </View>
      ) : results.length > 0 ? (
        <>
          <Text style={styles.resultCount}>
            {results.length} {results.length === 1 ? "rejse" : "rejser"}
          </Text>
          <View style={styles.grid}>
            {shown.map((trip) => (
              <View key={trip.id} style={[styles.gridItem, isDesktop && styles.gridItemDesktop]}>
                <TripCard trip={trip} isMember={isMember} teamBg={teamBgs[trip.homeTeam]} onUpgrade={onUpgrade} />
              </View>
            ))}
          </View>
          {results.length > visible && (
            <View style={styles.loadMoreWrap}>
              <Pressable style={styles.loadMoreBtn} onPress={() => setVisible((v) => v + PAGE_SIZE)}>
                <Text style={styles.loadMoreText}>Vis flere rejser ({results.length - visible})</Text>
              </Pressable>
            </View>
          )}
        </>
      ) : (
        <View style={styles.emptyCard}>
          <View style={styles.emptyIcon}>
            <IconPlane size={22} color={GOLD} />
          </View>
          <Text style={styles.emptyText}>
            {deals.length === 0 ? "Rejser kommer snart — hold øje her." : "Ingen rejser matcher dine filtre."}
          </Text>
          {hasFilters && (
            <Pressable style={styles.clearChip} onPress={clear}>
              <IconX size={13} color={GRAY} />
              <Text style={styles.clearChipText}>Ryd filtre</Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 44,
    marginBottom: 14,
  },
  searchInput: {
    flex: 1,
    fontFamily: "Inter",
    fontSize: 14,
    color: CLOUD,
    height: "100%",
    _web: { outlineStyle: "none" as any },
  },
  resultCount: { fontFamily: "InterSemiBold", fontSize: 12, letterSpacing: 0.3, color: GRAY, marginBottom: 12 },
  loadMoreWrap: { alignItems: "center", marginTop: 24 },
  loadMoreBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: GOLD,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 22,
    _web: { cursor: "pointer" as any },
  },
  loadMoreText: { fontFamily: "InterSemiBold", fontSize: 13, letterSpacing: 0.3, color: GOLD },

  filterRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8, marginBottom: 14 },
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
  chipActive: { backgroundColor: GOLD, borderColor: GOLD },
  chipText: { fontFamily: "InterSemiBold", fontSize: 12, letterSpacing: 0.3, color: GRAY },
  chipTextActive: { color: DARK },
  clearChip: { flexDirection: "row", alignItems: "center", gap: 6, height: 34, paddingHorizontal: 12, _web: { cursor: "pointer" as any } },
  clearChipText: { fontFamily: "InterSemiBold", fontSize: 12, color: GRAY },

  grid: { flexDirection: "row", flexWrap: "wrap", gap: 16, marginTop: 8 },
  gridItem: { width: "100%" },
  gridItemDesktop: { _web: { width: "calc((100% - 32px) / 3)" as any, flexGrow: 1 } },

  tripCard: {
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 16,
    overflow: "hidden",
    _web: { transition: "border-color 0.2s ease" as any },
  },
  // Hover (web): gold border — the exact same treatment as the platform's
  // podcast/content cards (see podcasts.web.tsx `cardHover`).
  tripCardHover: {
    borderColor: GOLD,
  },
  tripTop: { position: "relative", minHeight: 150, padding: 16, justifyContent: "space-between", overflow: "hidden" },
  tripImg: { opacity: 0.32 },
  tripTopRow: { flexDirection: "row", position: "relative", justifyContent: "space-between", alignItems: "flex-start", gap: 8 },
  leagueBadge: { alignSelf: "flex-start", backgroundColor: "rgba(14,10,22,0.55)", borderRadius: 6, paddingVertical: 4, paddingHorizontal: 9 },
  leagueBadgeText: { fontFamily: "InterSemiBold", fontSize: 9, letterSpacing: 1, color: CLOUD, textTransform: "uppercase" },
  soldOutBadge: { alignSelf: "flex-start", backgroundColor: "rgba(213,13,53,0.92)", borderRadius: 6, paddingVertical: 4, paddingHorizontal: 9 },
  soldOutBadgeText: { fontFamily: "InterSemiBold", fontSize: 9, letterSpacing: 1, color: CLOUD, textTransform: "uppercase" },
  soldOutBox: { opacity: 0.6 },
  tripMatch: { fontFamily: "Anton", fontSize: 20, lineHeight: 24, ...antonLineBox(20, 24), position: "relative" },
  tripMeta: { fontFamily: "InterSemiBold", fontSize: 11.5, marginTop: 6, opacity: 0.85, position: "relative" },

  tripFooter: {
    padding: 16,
    gap: 12,
    backgroundColor: PANEL,
    borderTopWidth: 1,
    borderTopColor: BORDER,
  },
  rabatRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  rabatLabel: { fontFamily: "InterSemiBold", fontSize: 10, letterSpacing: 0.8, color: GRAY, textTransform: "uppercase" },
  rabatBadge: { backgroundColor: "rgba(74,222,128,0.15)", borderRadius: 6, paddingVertical: 3, paddingHorizontal: 8 },
  rabatBadgeText: { fontFamily: "InterBold", fontSize: 11, color: GREEN },
  priceBoxes: { flexDirection: "row", gap: 10 },
  priceBox: { flex: 1, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 14, position: "relative", overflow: "hidden" },
  priceBoxClickable: { _web: { cursor: "pointer" as any } },
  memberBox: { backgroundColor: "rgba(242,201,76,0.12)", borderWidth: 1, borderColor: "rgba(242,201,76,0.3)" },
  memberBoxLocked: { backgroundColor: "rgba(255,255,255,0.04)", borderColor: BORDER },
  normalBox: { backgroundColor: "rgba(0,0,0,0.3)", borderWidth: 1, borderColor: BORDER },
  priceBoxLabel: { fontFamily: "InterSemiBold", fontSize: 9.5, letterSpacing: 0.6, color: GRAY, textTransform: "uppercase", marginBottom: 4 },
  // Reserve room on the member-price label so the corner lock never overlaps it.
  lockedLabel: { paddingRight: 20 },
  priceBoxValue: { fontFamily: "Anton", fontSize: 18, color: CLOUD },
  memberValue: { color: GOLD },
  lockedValue: { color: "rgba(255,255,255,0.4)" },
  lockChip: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
  seeTrip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: GOLD,
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 14,
    _web: { cursor: "pointer" as any },
  },
  seeTripText: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 0.5, color: DARK },

  loadingCard: { backgroundColor: PANEL, borderWidth: 1, borderColor: BORDER, borderRadius: 16, paddingVertical: 48, alignItems: "center" },
  loadingText: { fontFamily: "Inter", fontSize: 14, color: GRAY },
  emptyCard: {
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 16,
    paddingVertical: 40,
    alignItems: "center",
    gap: 14,
  },
  emptyIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: "rgba(242,201,76,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  emptyText: { fontFamily: "Inter", fontSize: 14, color: GRAY, textAlign: "center" },
});
