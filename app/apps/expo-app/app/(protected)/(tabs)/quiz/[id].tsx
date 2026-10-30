import { useEffect, useMemo, useState } from "react";
// eslint-disable-next-line no-restricted-imports -- mirrors the app's other screens, which style RN primitives directly.
import { ActivityIndicator, Image, Pressable, ScrollView, Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { router, useLocalSearchParams } from "expo-router";
import { IconArrowLeft, IconCheck, IconClockHour3, IconHourglassHigh, IconX } from "@tabler/icons-react-native";
import { useQuiz, useQuizResult, useSubmitAnswer, type QuizDetail } from "@/api/quizzes";
import { webAsset } from "@/utils/webAsset";

const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.08)";
const GREEN = "#4ADE80";
const RED = "#F87171";

type Mode = "open" | "awaiting" | "graded";

const modeOf = (quiz: QuizDetail, now: number): Mode => {
  if (quiz.status === "graded") return "graded";
  return new Date(quiz.deadline).getTime() > now ? "open" : "awaiting";
};

const pad = (n: number) => String(n).padStart(2, "0");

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
    <View style={styles.headChip}>
      <IconClockHour3 size={14} color={GOLD} />
      <Text style={styles.headChipText}>Lukker om {label}</Text>
    </View>
  );
};

/** One option row. Visual state depends on the quiz mode and (when graded) the
 *  reveal: correct in green, a wrong pick in red, the viewer's pick outlined. */
const OptionRow = ({
  label,
  selected,
  disabled,
  correct,
  wrongPick,
  onPress,
}: {
  label: string;
  selected: boolean;
  disabled: boolean;
  correct?: boolean;
  wrongPick?: boolean;
  onPress?: () => void;
}) => {
  const borderColor = correct ? GREEN : wrongPick ? RED : selected ? GOLD : BORDER;
  const markColor = correct ? GREEN : wrongPick ? RED : selected ? GOLD : "transparent";
  return (
    <Pressable
      style={[styles.option, { borderColor }]}
      disabled={disabled}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
    >
      <View
        style={[
          styles.optionMark,
          {
            borderColor: markColor === "transparent" ? BORDER : markColor,
            backgroundColor: selected || correct || wrongPick ? markColor : "transparent",
          },
        ]}
      >
        {correct ? (
          <IconCheck size={14} color={DARK} strokeWidth={3} />
        ) : wrongPick ? (
          <IconX size={14} color={DARK} strokeWidth={3} />
        ) : selected ? (
          <IconCheck size={14} color={DARK} strokeWidth={3} />
        ) : null}
      </View>
      <Text style={[styles.optionLabel, (correct || wrongPick || selected) && { color: CLOUD }]}>{label}</Text>
    </Pressable>
  );
};

export default function QuizPlayScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const quizId = String(id);
  const { data: quiz, isLoading } = useQuiz(quizId);

  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const mode: Mode | null = quiz ? modeOf(quiz, now) : null;
  const submit = useSubmitAnswer(quizId);
  const [notice, setNotice] = useState<string | null>(null);

  // Reveal rows only once graded.
  const { data: result = [] } = useQuizResult(quizId, mode === "graded");
  const resultByQuestion = useMemo(() => {
    const map: Record<string, { correct_option_id: string | null; your_option_id: string | null; your_points: number }> = {};
    for (const r of result) map[r.question_id] = r;
    return map;
  }, [result]);
  const totalPoints = useMemo(() => result.reduce((sum, r) => sum + (r.your_points ?? 0), 0), [result]);
  const correctCount = useMemo(() => result.filter((r) => (r.your_points ?? 0) > 0).length, [result]);

  const onPick = (questionId: string, optionId: string) => {
    setNotice(null);
    submit.mutate(
      { questionId, optionId },
      {
        onError: (e: unknown) => {
          const msg = e instanceof Error ? e.message : "";
          setNotice(msg.includes("deadline") ? "Deadline er nået — dine svar er nu låst." : "Kunne ikke gemme svaret. Prøv igen.");
        },
      },
    );
  };

  const Header = () => (
    <View style={styles.headerWrap}>
      <Pressable style={styles.back} onPress={() => router.push("/quiz" as never)} accessibilityRole="button" accessibilityLabel="Tilbage">
        <IconArrowLeft size={16} color={GRAY} />
        <Text style={styles.backText}>Quizzer</Text>
      </Pressable>
      {!!quiz?.image && <Image source={{ uri: webAsset(quiz.image) }} style={styles.hero} resizeMode="cover" />}
      <Text style={styles.title}>{quiz?.title}</Text>
      {!!quiz?.description && <Text style={styles.desc}>{quiz.description}</Text>}
    </View>
  );

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={GOLD} />
      </View>
    );
  }
  if (!quiz || !mode) {
    return (
      <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
        <View style={styles.inner}>
          <Header />
          <View style={styles.banner}>
            <Text style={styles.bannerText}>Quizzen blev ikke fundet.</Text>
          </View>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
      <View style={styles.inner}>
        <Header />

        {/* Status banner */}
        {mode === "open" && (
          <View style={styles.statusRow}>
            <Countdown target={new Date(quiz.deadline).getTime()} />
            <Text style={styles.hint}>Dine svar gemmes automatisk — du kan ændre dem indtil deadline.</Text>
          </View>
        )}
        {mode === "awaiting" && (
          <View style={[styles.banner, styles.bannerInfo]}>
            <IconHourglassHigh size={16} color={GOLD} />
            <Text style={styles.bannerText}>
              Deadline er nået. Resultatet offentliggøres snart — så kan du se de rigtige svar og dine point.
            </Text>
          </View>
        )}
        {mode === "graded" && (
          <View style={styles.scoreCard}>
            <Text style={styles.scorePoints}>+{totalPoints}</Text>
            <View>
              <Text style={styles.scoreLabel}>POINT</Text>
              <Text style={styles.scoreSub}>
                {correctCount} af {quiz.questions.length} rigtige
              </Text>
            </View>
          </View>
        )}

        {notice && (
          <View style={[styles.banner, styles.bannerWarn]}>
            <Text style={styles.bannerText}>{notice}</Text>
          </View>
        )}

        {/* Questions */}
        <View style={styles.questions}>
          {quiz.questions.map((q, qi) => {
            const res = resultByQuestion[q.id];
            const myPick = mode === "graded" ? (res?.your_option_id ?? null) : (quiz.answers[q.id] ?? null);
            return (
              <View key={q.id} style={styles.qCard}>
                <View style={styles.qHead}>
                  <Text style={styles.qIndex}>{qi + 1}</Text>
                  <Text style={styles.qPrompt}>{q.prompt}</Text>
                  {mode === "graded" && (
                    <View style={[styles.qPoints, (res?.your_points ?? 0) > 0 ? styles.qPointsGood : styles.qPointsZero]}>
                      <Text style={[styles.qPointsText, { color: (res?.your_points ?? 0) > 0 ? GREEN : GRAY }]}>+{res?.your_points ?? 0}</Text>
                    </View>
                  )}
                </View>
                <View style={styles.options}>
                  {q.options.map((o) => {
                    const selected = myPick === o.id;
                    const correct = mode === "graded" && res?.correct_option_id === o.id;
                    const wrongPick = mode === "graded" && selected && res?.correct_option_id !== o.id;
                    return (
                      <OptionRow
                        key={o.id}
                        label={o.label}
                        selected={selected}
                        disabled={mode !== "open" || submit.isPending}
                        correct={correct}
                        wrongPick={wrongPick}
                        onPress={mode === "open" ? () => onPick(q.id, o.id) : undefined}
                      />
                    );
                  })}
                </View>
              </View>
            );
          })}
        </View>

        {mode === "graded" && (
          <Pressable style={styles.lbBtn} onPress={() => router.push("/quiz/leaderboard" as never)} accessibilityRole="button">
            <Text style={styles.lbBtnText}>Se ranglisten</Text>
          </Pressable>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: DARK },
  pageContent: { flexGrow: 1, paddingBottom: 90 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: DARK, paddingVertical: 80 },
  inner: { paddingHorizontal: 20, paddingTop: 20, maxWidth: 720, width: "100%", alignSelf: "center" },

  headerWrap: { marginBottom: 18 },
  back: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 16 },
  backText: { fontFamily: "InterSemiBold", fontSize: 13, color: GRAY },
  hero: { width: "100%", height: 170, borderRadius: 16, marginBottom: 16 },
  title: { fontFamily: "Anton", fontSize: 28, color: CLOUD, marginBottom: 8 },
  desc: { fontFamily: "Inter", fontSize: 14, color: GRAY, lineHeight: 22 },

  statusRow: { gap: 10, marginBottom: 20 },
  headChip: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: "rgba(242,201,76,0.1)",
    borderWidth: 1,
    borderColor: "rgba(242,201,76,0.25)",
    borderRadius: 999,
    paddingVertical: 7,
    paddingHorizontal: 14,
  },
  headChipText: { fontFamily: "InterSemiBold", fontSize: 12.5, color: GOLD },
  hint: { fontFamily: "Inter", fontSize: 12.5, color: GRAY, lineHeight: 18 },

  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 14,
    padding: 16,
    marginBottom: 20,
  },
  bannerInfo: { backgroundColor: "rgba(242,201,76,0.08)", borderColor: "rgba(242,201,76,0.25)" },
  bannerWarn: { backgroundColor: "rgba(248,113,113,0.1)", borderColor: "rgba(248,113,113,0.3)" },
  bannerText: { flex: 1, fontFamily: "Inter", fontSize: 13.5, color: CLOUD, lineHeight: 20 },

  scoreCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: "rgba(74,222,128,0.25)",
    borderRadius: 16,
    padding: 18,
    marginBottom: 22,
  },
  scorePoints: { fontFamily: "Anton", fontSize: 40, color: GREEN, lineHeight: 42 },
  scoreLabel: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 1.3, color: GRAY },
  scoreSub: { fontFamily: "Inter", fontSize: 13.5, color: CLOUD, marginTop: 2 },

  questions: { gap: 16 },
  qCard: { backgroundColor: PANEL, borderRadius: 16, borderWidth: 1, borderColor: BORDER, padding: 18 },
  qHead: { flexDirection: "row", alignItems: "flex-start", gap: 12, marginBottom: 14 },
  qIndex: {
    fontFamily: "Anton",
    fontSize: 15,
    color: GOLD,
    minWidth: 22,
    height: 22,
    textAlign: "center",
    lineHeight: 22,
    backgroundColor: "rgba(242,201,76,0.12)",
    borderRadius: 7,
    overflow: "hidden",
  },
  qPrompt: { flex: 1, fontFamily: "InterSemiBold", fontSize: 15.5, color: CLOUD, lineHeight: 22 },
  qPoints: { borderRadius: 999, paddingVertical: 4, paddingHorizontal: 10 },
  qPointsGood: { backgroundColor: "rgba(74,222,128,0.14)" },
  qPointsZero: { backgroundColor: "rgba(255,255,255,0.05)" },
  qPointsText: { fontFamily: "Anton", fontSize: 14 },

  options: { gap: 10 },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "rgba(0,0,0,0.25)",
    borderWidth: 1.5,
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 14,
  },
  optionMark: {
    width: 22,
    height: 22,
    borderRadius: 999,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  optionLabel: { flex: 1, fontFamily: "Inter", fontSize: 14.5, color: GRAY, lineHeight: 20 },

  lbBtn: {
    marginTop: 26,
    alignSelf: "center",
    backgroundColor: GOLD,
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 28,
  },
  lbBtnText: { fontFamily: "Anton", fontSize: 15, color: DARK, letterSpacing: 0.4 },
});
