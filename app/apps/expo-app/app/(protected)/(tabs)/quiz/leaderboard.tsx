// eslint-disable-next-line no-restricted-imports -- mirrors the app's other screens, which style RN primitives directly.
import { ActivityIndicator, ScrollView, Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { IconTrophyFilled } from "@tabler/icons-react-native";
import { useUserProfileId } from "@/api/profile";
import { useQuizLeaderboard, type LeaderboardRow } from "@/api/quizzes";
import { Avatar } from "@/components/Avatar";

const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.08)";

const MEDALS: Record<number, string> = { 1: "#F2C94C", 2: "#C9CDD4", 3: "#CD7F32" };

const Row = ({ row, rank, isSelf }: { row: LeaderboardRow; rank: number; isSelf: boolean }) => {
  const medal = MEDALS[rank];
  return (
    <View style={[styles.row, isSelf && styles.rowSelf]}>
      <View style={styles.rankWrap}>{medal ? <IconTrophyFilled size={18} color={medal} /> : <Text style={styles.rankNum}>{rank}</Text>}</View>
      <Avatar
        size="s"
        profile={{
          id: row.user_id,
          public_name: row.public_name ?? "PL-fan",
          avatar_url: row.avatar_url,
          fan_of: row.fan_of,
          is_member: row.is_member ?? false,
          is_legacy_member: row.is_legacy_member ?? false,
        }}
      />
      <View style={styles.nameWrap}>
        <Text style={styles.name} numberOfLines={1}>
          {row.public_name ?? "PL-fan"}
          {isSelf ? "  (dig)" : ""}
        </Text>
        <Text style={styles.meta}>
          {row.correct_total} rigtige · {row.quizzes_played} quizzer
        </Text>
      </View>
      <View style={styles.pointsWrap}>
        <Text style={styles.points}>{row.total_points}</Text>
        <Text style={styles.pointsLabel}>POINT</Text>
      </View>
    </View>
  );
};

export default function QuizLeaderboardScreen() {
  const uid = useUserProfileId();
  const { data: rows = [], isLoading } = useQuizLeaderboard(50);

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
      <View style={styles.inner}>
        <Text style={styles.breadcrumb}>PROFIL / QUIZ / RANGLISTE</Text>
        <Text style={styles.h1}>Rangliste</Text>
        <Text style={styles.subtitle}>De bedste quiz-deltagere i PL Showet. Saml point ved at svare rigtigt i quizzerne.</Text>

        {isLoading ? (
          <View style={styles.loading}>
            <ActivityIndicator color={GOLD} />
          </View>
        ) : rows.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>Ingen point endnu — vær den første til at svare rigtigt i en quiz!</Text>
          </View>
        ) : (
          <View style={styles.list}>
            {rows.map((r, i) => (
              <Row key={r.user_id} row={r} rank={i + 1} isSelf={r.user_id === uid} />
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: DARK },
  pageContent: { flexGrow: 1, paddingBottom: 80 },
  inner: { paddingHorizontal: 20, paddingTop: 24, maxWidth: 720, width: "100%", alignSelf: "center" },
  breadcrumb: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 1.5, color: GOLD, marginBottom: 10 },
  h1: { fontFamily: "Anton", fontSize: 32, color: CLOUD, marginBottom: 10 },
  subtitle: { fontFamily: "Inter", fontSize: 14, color: GRAY, lineHeight: 22, marginBottom: 24, maxWidth: 560 },

  loading: { paddingVertical: 50, alignItems: "center" },
  empty: { backgroundColor: PANEL, borderRadius: 16, borderWidth: 1, borderColor: BORDER, padding: 28, alignItems: "center" },
  emptyText: { fontFamily: "Inter", fontSize: 14, color: GRAY, textAlign: "center" },

  list: { gap: 10 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: PANEL,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BORDER,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  rowSelf: { borderColor: "rgba(242,201,76,0.5)", backgroundColor: "rgba(242,201,76,0.06)" },
  rankWrap: { width: 26, alignItems: "center", justifyContent: "center" },
  rankNum: { fontFamily: "Anton", fontSize: 16, color: GRAY },
  nameWrap: { flex: 1, minWidth: 0 },
  name: { fontFamily: "InterSemiBold", fontSize: 14.5, color: CLOUD },
  meta: { fontFamily: "Inter", fontSize: 12, color: GRAY, marginTop: 2 },
  pointsWrap: { alignItems: "flex-end" },
  points: { fontFamily: "Anton", fontSize: 20, color: GOLD, lineHeight: 22 },
  pointsLabel: { fontFamily: "InterSemiBold", fontSize: 9, letterSpacing: 1, color: GRAY },
});
