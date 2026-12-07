import { useEffect, useMemo, useState } from "react";
// eslint-disable-next-line no-restricted-imports -- mirrors the app's other screens, which style RN primitives directly.
import { ActivityIndicator, Image, Pressable, ScrollView, Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { router } from "expo-router";
import { IconChecks, IconChevronRight, IconClockHour3, IconHourglassHigh, IconTrophyFilled } from "@tabler/icons-react-native";
import { useUserProfileId } from "@/api/profile";
import { useQuizzes, useQuizStanding, type QuizListItem } from "@/api/quizzes";
import { webAsset } from "@/utils/webAsset";
import { antonLineBox } from "@/utils/antonLineBox";

const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.08)";
const GREEN = "#4ADE80";

type Phase = "open" | "awaiting" | "graded";

const phaseOf = (q: QuizListItem, now: number): Phase => {
  if (q.status === "graded") return "graded";
  return new Date(q.deadline).getTime() > now ? "open" : "awaiting";
};

const pad = (n: number) => String(n).padStart(2, "0");

/** Compact "2d 04:12" style countdown to a deadline; ticks each second. */
const Countdown = ({ target }: { target: number }) => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const ms = Math.max(0, target - now);
  const d = Math.floor(ms / 86_400_000);
  const h = Math.floor((ms % 86_400_000) / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  const label = d > 0 ? `${d}d ${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(h)}:${pad(m)}:${pad(s)}`;
  return (
    <View style={styles.metaChip}>
      <IconClockHour3 size={14} color={GOLD} />
      <Text style={styles.metaText}>{label}</Text>
    </View>
  );
};

const deadlineLabel = (iso: string) =>
  new Date(iso).toLocaleDateString("da-DK", { timeZone: "Europe/Copenhagen", day: "numeric", month: "short", year: "numeric" });

const QuizCard = ({ quiz, phase }: { quiz: QuizListItem; phase: Phase }) => {
  const answered = quiz.answeredCount;
  const total = quiz.questionCount;
  const allAnswered = total > 0 && answered >= total;

  return (
    <Pressable style={styles.card} onPress={() => router.push(`/quiz/${quiz.id}` as never)} accessibilityRole="button">
      {!!quiz.image && <Image source={{ uri: webAsset(quiz.image) }} style={styles.cardImage} resizeMode="cover" />}
      <View style={styles.cardBody}>
        <Text style={styles.cardTitle} numberOfLines={2}>
          {quiz.title}
        </Text>
        {!!quiz.description && (
          <Text style={styles.cardDesc} numberOfLines={2}>
            {quiz.description}
          </Text>
        )}

        <View style={styles.cardMetaRow}>
          {phase === "open" && <Countdown target={new Date(quiz.deadline).getTime()} />}
          {phase === "awaiting" && (
            <View style={styles.metaChip}>
              <IconHourglassHigh size={14} color={GOLD} />
              <Text style={styles.metaText}>Resultat på vej</Text>
            </View>
          )}
          {phase === "graded" && (
            <View style={styles.metaChip}>
              <IconChecks size={14} color={GREEN} />
              <Text style={[styles.metaText, { color: GREEN }]}>Bedømt · {deadlineLabel(quiz.deadline)}</Text>
            </View>
          )}

          {total > 0 && (
            <View style={[styles.answerPill, allAnswered && styles.answerPillDone]}>
              <Text style={[styles.answerPillText, allAnswered && styles.answerPillTextDone]}>
                {answered}/{total} besvaret
              </Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.cardCta}>
        <Text style={styles.cardCtaText}>
          {phase === "open" ? (allAnswered ? "Ret svar" : "Svar nu") : phase === "graded" ? "Se resultat" : "Se svar"}
        </Text>
        <IconChevronRight size={16} color={GOLD} />
      </View>
    </Pressable>
  );
};

const Section = ({ title, quizzes, phase }: { title: string; quizzes: QuizListItem[]; phase: Phase }) => {
  if (quizzes.length === 0) return null;
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.sectionList}>
        {quizzes.map((q) => (
          <QuizCard key={q.id} quiz={q} phase={phase} />
        ))}
      </View>
    </View>
  );
};

export default function QuizListScreen() {
  const uid = useUserProfileId();
  const { data: quizzes = [], isLoading } = useQuizzes();
  const { data: standing } = useQuizStanding(uid);

  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  const { open, awaiting, graded } = useMemo(() => {
    const groups: Record<Phase, QuizListItem[]> = { open: [], awaiting: [], graded: [] };
    for (const q of quizzes) groups[phaseOf(q, now)].push(q);
    return groups;
  }, [quizzes, now]);

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
      <View style={styles.inner}>
        <Text style={styles.breadcrumb}>PROFIL / QUIZ</Text>
        <Text style={styles.h1}>Quiz</Text>
        <Text style={styles.subtitle}>Svar rigtigt og saml point. +1 point for hvert korrekt svar — se hvor du ligger på ranglisten.</Text>

        {/* Your standing */}
        <View style={styles.standing}>
          <View style={styles.standingMain}>
            <Text style={styles.standingPoints}>{standing?.total_points ?? 0}</Text>
            <Text style={styles.standingLabel}>DINE POINT</Text>
          </View>
          <View style={styles.standingDivider} />
          <View style={styles.standingCol}>
            <Text style={styles.standingVal}>{standing?.rank ? `#${standing.rank}` : "—"}</Text>
            <Text style={styles.standingSub}>Placering</Text>
          </View>
          <View style={styles.standingCol}>
            <Text style={styles.standingVal}>{standing?.quizzes_played ?? 0}</Text>
            <Text style={styles.standingSub}>Quizzer</Text>
          </View>
          <Pressable
            style={styles.standingBtn}
            onPress={() => router.push("/quiz/leaderboard" as never)}
            accessibilityRole="button"
            accessibilityLabel="Se ranglisten"
          >
            <IconTrophyFilled size={16} color={DARK} />
            <Text style={styles.standingBtnText}>Rangliste</Text>
          </Pressable>
        </View>

        {isLoading ? (
          <View style={styles.loading}>
            <ActivityIndicator color={GOLD} />
          </View>
        ) : quizzes.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>Ingen quizzer lige nu — hold øje, en ny er på vej!</Text>
          </View>
        ) : (
          <>
            <Section title="ÅBNE QUIZZER" quizzes={open} phase="open" />
            <Section title="AFVENTER RESULTAT" quizzes={awaiting} phase="awaiting" />
            <Section title="TIDLIGERE" quizzes={graded} phase="graded" />
          </>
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

  standing: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    backgroundColor: PANEL,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 18,
    marginBottom: 28,
    flexWrap: "wrap",
  },
  standingMain: { minWidth: 72 },
  // antonLineBox: Anton below its natural line height clips the glyph tops on iOS ("0" showed half).
  standingPoints: { fontFamily: "Anton", fontSize: 38, color: GOLD, lineHeight: 40, ...antonLineBox(38, 40) },
  standingLabel: { fontFamily: "InterSemiBold", fontSize: 10, letterSpacing: 1.2, color: GRAY, marginTop: 2 },
  standingDivider: { width: 1, alignSelf: "stretch", backgroundColor: BORDER },
  standingCol: { gap: 2 },
  standingVal: { fontFamily: "Anton", fontSize: 20, color: CLOUD },
  standingSub: { fontFamily: "Inter", fontSize: 11, color: GRAY },
  standingBtn: {
    marginLeft: "auto",
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: GOLD,
    borderRadius: 999,
    paddingVertical: 9,
    paddingHorizontal: 16,
  },
  standingBtnText: { fontFamily: "InterSemiBold", fontSize: 12.5, color: DARK, letterSpacing: 0.3 },

  loading: { paddingVertical: 50, alignItems: "center" },
  empty: { backgroundColor: PANEL, borderRadius: 16, borderWidth: 1, borderColor: BORDER, padding: 28, alignItems: "center" },
  emptyText: { fontFamily: "Inter", fontSize: 14, color: GRAY, textAlign: "center" },

  section: { marginBottom: 28 },
  sectionTitle: { fontFamily: "InterSemiBold", fontSize: 12, letterSpacing: 1.5, color: GOLD, marginBottom: 14 },
  sectionList: { gap: 14 },

  card: { backgroundColor: PANEL, borderRadius: 18, borderWidth: 1, borderColor: BORDER, overflow: "hidden" },
  cardImage: { width: "100%", height: 150 },
  cardBody: { padding: 18, gap: 8 },
  cardTitle: { fontFamily: "Anton", fontSize: 20, color: CLOUD },
  cardDesc: { fontFamily: "Inter", fontSize: 13.5, color: GRAY, lineHeight: 20 },
  cardMetaRow: { flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap", marginTop: 4 },
  metaChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(0,0,0,0.3)",
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  metaText: { fontFamily: "InterSemiBold", fontSize: 12, color: CLOUD },
  answerPill: {
    backgroundColor: "rgba(242,201,76,0.12)",
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  answerPillDone: { backgroundColor: "rgba(74,222,128,0.14)" },
  answerPillText: { fontFamily: "InterSemiBold", fontSize: 12, color: GOLD },
  answerPillTextDone: { color: GREEN },

  cardCta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 4,
    borderTopWidth: 1,
    borderTopColor: BORDER,
    paddingVertical: 12,
    paddingHorizontal: 18,
  },
  cardCtaText: { fontFamily: "InterSemiBold", fontSize: 13, color: GOLD, letterSpacing: 0.3 },
});
