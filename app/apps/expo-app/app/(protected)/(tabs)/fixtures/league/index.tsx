// eslint-disable-next-line no-restricted-imports -- mirrors the web Venneligaer screen, which styles RN primitives directly.
import { Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { router } from "expo-router";
import { IconChevronRight, IconPlus, IconSearch, IconUsers } from "@tabler/icons-react-native";
import { useFixturesActiveSeasonId, useFixturesLeagues } from "@/api/fixtures";
import { useUserProfileId } from "@/api/profile";
import { useRoundNumber } from "@/utils/useRoundNumber";
import { useIsMember } from "@/utils/useUserProfile";
import { useSubscribe } from "@/services/subscription/useSubscribe";
import { track } from "@/tracking";
import { FixturesLeague } from "@/types/Fixtures";

/**
 * Native twin of `fixtures/league/index.web.tsx`.
 *
 * "Opret venneliga" used to be a plus button in the stack header; the site puts
 * it on the page as a pair of buttons above the list, and so does this. The
 * paywall check behind it is unchanged — a free user is sent to the membership
 * flow with the same tracking event.
 */

const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.08)";

const LeagueCard = ({ league, selfId }: { league: FixturesLeague; selfId: string | null }) => {
  const members = league.members ?? [];
  const self = members.find((m) => m.user_id === selfId);
  return (
    <Pressable style={styles.leagueCard} onPress={() => router.push(`/fixtures/league/${league.id}`)}>
      <View style={styles.leagueIcon}>
        <IconUsers size={18} color={GOLD} />
      </View>
      <View style={styles.leagueInfo}>
        <Text style={styles.leagueName} numberOfLines={1}>
          {league.name}
        </Text>
        <Text style={styles.leagueMeta}>{members.length} spillere</Text>
      </View>
      {self?.rank != null && (
        <View style={styles.leagueRank}>
          <Text style={styles.leagueRankValue}>#{self.rank}</Text>
          <Text style={styles.leagueRankTotal}>ud af {members.length}</Text>
        </View>
      )}
      <IconChevronRight size={18} color={GRAY} />
    </Pressable>
  );
};

export default function FixturesLeagues() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  const selfId = useUserProfileId();
  const isMember = useIsMember();
  const subscribe = useSubscribe();
  const { data: seasonId } = useFixturesActiveSeasonId();
  const { data: roundNumber } = useRoundNumber();
  const { data: leagues, isFetched } = useFixturesLeagues({ seasonId, roundNumber });

  const handleCreate = () => {
    track("FIXTURES_INITIALIZE_CREATE_LEAGUE_ATTEMPT", { success: isMember });
    if (!isMember) {
      subscribe({ source: "fixtures" });
      return;
    }
    router.push("/fixtures/league/create");
  };

  const hasLeagues = !!leagues && leagues.length > 0;

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent} showsVerticalScrollIndicator={false}>
      <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
        <Text style={styles.breadcrumb}>PROFIL / FIXTURES / VENNELIGAER</Text>
        <Text style={styles.h1}>Venneligaer</Text>
        <Text style={styles.subtitle}>Dyst mod dine venner i jeres helt egen ligatabel.</Text>

        {/* Actions */}
        <View style={[styles.actions, isDesktop && styles.actionsDesktop]}>
          <Pressable style={styles.primaryAction} onPress={handleCreate}>
            <IconPlus size={18} color={DARK} />
            <Text style={styles.primaryActionText}>Opret venneliga</Text>
          </Pressable>
          <Pressable style={styles.ghostAction} onPress={() => router.push("/fixtures/league/find")}>
            <IconSearch size={18} color={CLOUD} />
            <Text style={styles.ghostActionText}>Find venneliga</Text>
          </Pressable>
        </View>

        {/* Leagues */}
        {isFetched &&
          (hasLeagues ? (
            <View style={styles.leagueList}>
              {leagues.map((league) => (
                <LeagueCard key={league.id} league={league} selfId={selfId} />
              ))}
            </View>
          ) : (
            <View style={styles.empty}>
              <View style={styles.emptyIcon}>
                <IconUsers size={24} color={GOLD} />
              </View>
              <Text style={styles.emptyTitle}>Du er ikke med i nogen venneligaer endnu</Text>
              <Text style={styles.emptyBody}>Opret din egen liga og inviter vennerne — eller find en eksisterende at være med i.</Text>
            </View>
          ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: DARK },
  pageContent: { flexGrow: 1, paddingBottom: 80 },
  inner: { paddingHorizontal: 20, paddingTop: 24 },
  innerDesktop: { paddingHorizontal: 40, paddingTop: 28 },
  breadcrumb: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 1.5, color: GOLD, marginBottom: 10 },
  h1: { fontFamily: "Anton", fontSize: 32, color: CLOUD, marginBottom: 10 },
  subtitle: { fontFamily: "Inter", fontSize: 14, color: GRAY, lineHeight: 22, marginBottom: 24, maxWidth: 560 },

  actions: { flexDirection: "column", gap: 12, marginBottom: 28 },
  actionsDesktop: { flexDirection: "row" },
  primaryAction: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: GOLD,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 22,
  },
  primaryActionText: { fontFamily: "InterSemiBold", fontSize: 14, color: DARK, letterSpacing: 0.3 },
  ghostAction: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 22,
  },
  ghostActionText: { fontFamily: "InterSemiBold", fontSize: 14, color: CLOUD, letterSpacing: 0.3 },

  leagueList: { gap: 10 },
  leagueCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  leagueIcon: {
    width: 42,
    height: 42,
    borderRadius: 11,
    backgroundColor: "rgba(242,201,76,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  leagueInfo: { flex: 1, minWidth: 0 },
  leagueName: { fontFamily: "InterSemiBold", fontSize: 15, color: CLOUD },
  leagueMeta: { fontFamily: "Inter", fontSize: 12, color: GRAY, marginTop: 2 },
  leagueRank: { alignItems: "flex-end" },
  leagueRankValue: { fontFamily: "Anton", fontSize: 18, color: GOLD },
  leagueRankTotal: { fontFamily: "Inter", fontSize: 10, color: GRAY },

  empty: { alignItems: "center", paddingVertical: 40, paddingHorizontal: 20 },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: "rgba(242,201,76,0.12)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  emptyTitle: { fontFamily: "Anton", fontSize: 18, color: CLOUD, textAlign: "center", marginBottom: 8 },
  emptyBody: { fontFamily: "Inter", fontSize: 14, color: GRAY, textAlign: "center", lineHeight: 22, maxWidth: 380 },
});
