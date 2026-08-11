import { useMemo, useState } from "react";
// eslint-disable-next-line no-restricted-imports -- web dashboard/landing screens use RN primitives directly.
import { Image, Linking, Pressable, Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { LinearGradient } from "expo-linear-gradient";
import { IconArrowRight, IconPlane, IconX } from "@tabler/icons-react-native";
import { TravelDeal, TravelLeague, useTravelDeals } from "@/api/travel";
import { getClub } from "@/utils/getClub";
import { track } from "@/tracking";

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
const BORDER = "rgba(255,255,255,0.08)";

const TRAVEL_SENSE_URL =
  "https://www.travelsense.dk/flere-kampe-en-weekend/3948-pl-showet-grupperejse-everton-liverpool.html";

const openTravelSense = (url?: string | null) => {
  track("REJSER_OPEN_TRAVEL_SENSE", { url: url ?? TRAVEL_SENSE_URL });
  Linking.openURL(url ?? TRAVEL_SENSE_URL);
};

const fmtPrice = (n?: number | null) => (n != null ? `${n.toLocaleString("da-DK")} kr.` : "—");

const LEAGUES: { key: TravelLeague; label: string }[] = [
  { key: "premier-league", label: "Premier League" },
  { key: "championship", label: "Championship" },
];

// ── Trip card — club-coloured, like the digital membership card ───────────────
const TripCard = ({ trip, isMember }: { trip: TravelDeal; isMember: boolean }) => {
  const home = getClub(trip.homeTeam);
  const gradient = (home?.colors.background ?? ["#2D0539", "#1A0028"]) as [string, string, ...string[]];
  const fg = home?.colors.foreground ?? CLOUD;

  return (
    <Pressable style={styles.tripCard} onPress={() => openTravelSense(trip.url)}>
      <View style={styles.tripTop}>
        <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFillObject} />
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
        <View style={styles.tripPrices}>
          {trip.normalPrice != null && (
            <Text style={[styles.normalPrice, isMember && styles.normalPriceStruck]}>Normalpris {fmtPrice(trip.normalPrice)}</Text>
          )}
          {trip.memberPrice != null && (
            <View style={styles.memberPriceRow}>
              <Text style={styles.memberPrice}>{fmtPrice(trip.memberPrice)}</Text>
              <Text style={styles.memberPriceLabel}>som medlem</Text>
            </View>
          )}
        </View>
        <View style={styles.seeTrip}>
          <Text style={styles.seeTripText}>SE REJSE</Text>
          <IconArrowRight size={14} color={DARK} />
        </View>
      </View>
    </Pressable>
  );
};

const Chip = ({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) => (
  <Pressable style={[styles.chip, active && styles.chipActive]} onPress={onPress}>
    <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
  </Pressable>
);

export const TravelTrips = ({ isMember, isDesktop = true }: { isMember: boolean; isDesktop?: boolean }) => {
  const { data: deals = [], isLoading } = useTravelDeals();
  const [league, setLeague] = useState<TravelLeague | null>(null);
  const [team, setTeam] = useState<string | null>(null);

  const teams = useMemo(() => {
    const codes = Array.from(new Set(deals.filter((d) => !league || d.league === league).map((d) => d.homeTeam)));
    return codes.map((code) => ({ code, name: getClub(code)?.name ?? code })).sort((a, b) => a.name.localeCompare(b.name, "da"));
  }, [deals, league]);

  const results = useMemo(
    () => deals.filter((d) => (!league || d.league === league) && (!team || d.homeTeam === team)),
    [deals, league, team],
  );

  const hasFilters = !!league || !!team;
  const clear = () => {
    setLeague(null);
    setTeam(null);
  };

  return (
    <View>
      {/* League filter */}
      <View style={styles.filterRow}>
        <Chip label="Alle ligaer" active={!league} onPress={clear} />
        {LEAGUES.map((l) => (
          <Chip key={l.key} label={l.label} active={league === l.key} onPress={() => { setLeague(l.key); setTeam(null); }} />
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
        <View style={styles.grid}>
          {results.map((trip) => (
            <View key={trip.id} style={[styles.gridItem, isDesktop && styles.gridItemDesktop]}>
              <TripCard trip={trip} isMember={isMember} />
            </View>
          ))}
        </View>
      ) : (
        <View style={styles.emptyCard}>
          <View style={styles.emptyIcon}>
            <IconPlane size={22} color={GOLD} />
          </View>
          <Text style={styles.emptyText}>{deals.length === 0 ? "Rejser kommer snart — hold øje her." : "Ingen rejser matcher dine filtre."}</Text>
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
    _web: { cursor: "pointer" as any, transition: "transform 0.15s ease, border-color 0.15s ease" as any },
  },
  tripTop: { position: "relative", minHeight: 150, padding: 16, justifyContent: "space-between", overflow: "hidden" },
  tripImg: { opacity: 0.32 },
  tripTopRow: { flexDirection: "row", position: "relative" },
  leagueBadge: { alignSelf: "flex-start", backgroundColor: "rgba(14,10,22,0.55)", borderRadius: 6, paddingVertical: 4, paddingHorizontal: 9 },
  leagueBadgeText: { fontFamily: "InterSemiBold", fontSize: 9, letterSpacing: 1, color: CLOUD, textTransform: "uppercase" },
  tripMatch: { fontFamily: "Anton", fontSize: 20, lineHeight: 24, position: "relative" },
  tripMeta: { fontFamily: "InterSemiBold", fontSize: 11.5, marginTop: 6, opacity: 0.85, position: "relative" },

  tripFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    padding: 16,
    backgroundColor: PANEL,
    borderTopWidth: 1,
    borderTopColor: BORDER,
  },
  tripPrices: { flexShrink: 1 },
  normalPrice: { fontFamily: "Inter", fontSize: 12, color: GRAY },
  normalPriceStruck: { textDecorationLine: "line-through" },
  memberPriceRow: { flexDirection: "row", alignItems: "baseline", gap: 6, marginTop: 2 },
  memberPrice: { fontFamily: "Anton", fontSize: 20, color: GOLD },
  memberPriceLabel: { fontFamily: "InterSemiBold", fontSize: 10, letterSpacing: 0.4, color: GRAY, textTransform: "uppercase" },
  seeTrip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: GOLD,
    borderRadius: 10,
    paddingVertical: 9,
    paddingHorizontal: 14,
    flexShrink: 0,
  },
  seeTripText: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 0.5, color: DARK },

  loadingCard: { backgroundColor: PANEL, borderWidth: 1, borderColor: BORDER, borderRadius: 16, paddingVertical: 48, alignItems: "center" },
  loadingText: { fontFamily: "Inter", fontSize: 14, color: GRAY },
  emptyCard: { backgroundColor: PANEL, borderWidth: 1, borderColor: BORDER, borderRadius: 16, paddingVertical: 40, alignItems: "center", gap: 14 },
  emptyIcon: { width: 48, height: 48, borderRadius: 14, backgroundColor: "rgba(242,201,76,0.12)", alignItems: "center", justifyContent: "center" },
  emptyText: { fontFamily: "Inter", fontSize: 14, color: GRAY, textAlign: "center" },
});
