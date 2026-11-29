import { useCallback, useEffect, useMemo, useRef, useState } from "react";
// eslint-disable-next-line no-restricted-imports -- mirrors the app's other screens, which style RN primitives directly.
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import * as ScreenCapture from "expo-screen-capture";
import { router, useLocalSearchParams } from "expo-router";
import { IconArrowLeft, IconCheck, IconClockHour3, IconEyeOff, IconX } from "@tabler/icons-react-native";
import { isWeb } from "@/utils/isIOS";
import {
  useQuiz,
  useQuizProgress,
  useStartQuestion,
  useSubmitAndLock,
  type QuizLockResult,
  type QuizProgressRow,
} from "@/api/quizzes";
import { webAsset } from "@/utils/webAsset";

const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.08)";
const GREEN = "#4ADE80";
const RED = "#F87171";

type Phase = "intro" | "playing" | "done";

const mmss = (s: number) => {
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, "0")}`;
};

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
        {correct || selected ? (
          <IconCheck size={14} color={DARK} strokeWidth={3} />
        ) : wrongPick ? (
          <IconX size={14} color={DARK} strokeWidth={3} />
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
  const { data: progress = [] } = useQuizProgress(quizId);
  const startQ = useStartQuestion(quizId);
  const lockQ = useSubmitAndLock(quizId);

  const questions = useMemo(() => quiz?.questions ?? [], [quiz]);

  const [phase, setPhase] = useState<Phase>("intro");
  const [curIndex, setCurIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [reveal, setReveal] = useState<QuizLockResult | null>(null);
  const [imgReady, setImgReady] = useState(false);
  const [startError, setStartError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [obscured, setObscured] = useState(false);
  const lockingRef = useRef(false);

  const current = questions[curIndex];

  // ── Anti-cheat ──────────────────────────────────────────────────────────
  // Block screen capture while the quiz is on screen (Android: FLAG_SECURE →
  // screenshots + recordings blocked, app hidden in the app switcher). Native
  // only — the web module throws UnavailabilityError. Released on unmount.
  useEffect(() => {
    if (isWeb) return;
    ScreenCapture.preventScreenCaptureAsync().catch(() => {});
    const sub = ScreenCapture.addScreenshotListener(() => {
      // iOS can't block screenshots (OS limitation) — detect and warn instead.
      Alert.alert("Screenshots er slået fra", "Du kan ikke tage screenshots eller optage skærmen under en quiz.");
    });
    return () => {
      sub.remove();
      ScreenCapture.allowScreenCaptureAsync().catch(() => {});
    };
  }, []);

  // Web: block copy / cut / right-click / text-selection so questions can't be
  // lifted into an AI. (RN Text is already non-selectable on native.)
  useEffect(() => {
    if (!isWeb || typeof document === "undefined") return;
    const block = (e: Event) => e.preventDefault();
    const events = ["copy", "cut", "contextmenu", "selectstart"];
    events.forEach((ev) => document.addEventListener(ev, block));
    return () => events.forEach((ev) => document.removeEventListener(ev, block));
  }, []);

  // Web screenshot DETERRENT (the OS itself can't be blocked from a web page):
  // blank the quiz the moment the tab/window loses focus — so a screen-share, a
  // recording, or an alt-tab-to-an-AI-then-screenshot captures a hidden screen.
  // Also catch the Windows PrintScreen key and wipe the clipboard.
  useEffect(() => {
    if (!isWeb || typeof document === "undefined") return;
    const onVis = () => setObscured(document.hidden);
    const hide = () => setObscured(true);
    const show = () => setObscured(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "PrintScreen") {
        setObscured(true);
        try {
          navigator.clipboard?.writeText("");
        } catch {
          /* clipboard may be blocked */
        }
      }
    };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("blur", hide);
    window.addEventListener("focus", show);
    window.addEventListener("keyup", onKey);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("blur", hide);
      window.removeEventListener("focus", show);
      window.removeEventListener("keyup", onKey);
    };
  }, []);

  // Prefetch the single quiz image before any timer starts (fair play).
  useEffect(() => {
    const img = quiz?.image;
    if (!img) {
      if (quiz) setImgReady(true);
      return;
    }
    let settled = false;
    const finish = () => {
      if (!settled) {
        settled = true;
        setImgReady(true);
      }
    };
    const url = webAsset(img);
    if (url) Image.prefetch(url).then(finish).catch(finish);
    else finish();
    const t = setTimeout(finish, 2500);
    return () => clearTimeout(t);
  }, [quiz]);

  const progressByQ = useMemo(() => {
    const m: Record<string, QuizProgressRow> = {};
    progress.forEach((r) => (m[r.question_id] = r));
    return m;
  }, [progress]);

  const firstUnlockedIndex = useMemo(
    () => questions.findIndex((q) => !progressByQ[q.id]?.locked),
    [questions, progressByQ],
  );

  const totalPoints = useMemo(() => progress.reduce((s, r) => s + (r.points ?? 0), 0), [progress]);
  const correctCount = useMemo(() => progress.filter((r) => r.is_correct).length, [progress]);

  // Enter a question: reset, then ask the server for its deadline.
  useEffect(() => {
    if (phase !== "playing" || !current) return;
    setSelected(null);
    setReveal(null);
    setRemaining(null);
    setStartError(false);
    lockingRef.current = false;
    let cancelled = false;
    startQ
      .mutateAsync(current.id)
      .then((res) => {
        if (cancelled) return;
        if (res.expired) {
          // Already auto-locked server-side — the lock RPC returns the stored reveal.
          return lockQ.mutateAsync({ questionId: current.id, optionId: null }).then((r) => {
            if (!cancelled) setReveal(r);
          });
        }
        setRemaining(res.remaining_seconds);
      })
      .catch((e) => {
        if (cancelled) return;
        // Only the benign "already locked" race advances; a transient failure must
        // NOT skip the question (that would cascade through the rest of the quiz).
        const msg = e instanceof Error ? e.message : String(e);
        if (/already locked/i.test(msg)) advance();
        else setStartError(true);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, curIndex, current?.id, retryKey]);

  const doLock = useCallback(() => {
    if (lockingRef.current || !current) return;
    lockingRef.current = true;
    lockQ
      .mutateAsync({ questionId: current.id, optionId: selected })
      .then((r) => setReveal(r))
      .catch(() => {
        lockingRef.current = false;
      });
  }, [current, selected, lockQ]);

  // Countdown — decremented locally from the server's remaining_seconds.
  useEffect(() => {
    if (phase !== "playing" || remaining === null || reveal) return;
    if (remaining <= 0) {
      doLock();
      return;
    }
    const t = setTimeout(() => setRemaining((r) => (r === null ? r : r - 1)), 1000);
    return () => clearTimeout(t);
  }, [remaining, reveal, phase, doLock]);

  const advance = useCallback(() => {
    const next = curIndex + 1;
    if (next >= questions.length) {
      setPhase("done");
      return;
    }
    setCurIndex(next);
  }, [curIndex, questions.length]);

  const onStart = () => {
    if (firstUnlockedIndex < 0) {
      setPhase("done");
      return;
    }
    setCurIndex(firstUnlockedIndex);
    setPhase("playing");
  };

  const Header = () => (
    <View style={styles.headerWrap}>
      <Pressable style={styles.back} onPress={() => router.push("/quiz" as never)} accessibilityRole="button" accessibilityLabel="Tilbage">
        <IconArrowLeft size={16} color={GRAY} />
        <Text style={styles.backText}>Quizzer</Text>
      </Pressable>
      {!!quiz?.image && <Image source={{ uri: webAsset(quiz.image) }} style={styles.hero} resizeMode="cover" />}
      <Text style={styles.title}>{quiz?.title}</Text>
    </View>
  );

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={GOLD} />
      </View>
    );
  }
  if (!quiz) {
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
    <>
      <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
      <View style={styles.inner}>
        <Header />

        {phase === "intro" && (
          <>
            {!!quiz.description && <Text style={styles.desc}>{quiz.description}</Text>}
            <View style={styles.introCard}>
              <Text style={styles.introText}>
                {questions.length} spørgsmål · hvert med sin egen nedtælling. Når tiden løber ud, låses spørgsmålet.
              </Text>
            </View>
            <Pressable
              style={[styles.primaryBtn, !imgReady && styles.btnDisabled]}
              disabled={!imgReady}
              onPress={onStart}
              accessibilityRole="button"
            >
              <Text style={styles.primaryBtnText}>{firstUnlockedIndex < 0 ? "Se resultat" : "Start quiz"}</Text>
            </Pressable>
          </>
        )}

        {phase === "playing" && current && (
          <View style={styles.qCard}>
            <View style={styles.qTop}>
              <Text style={styles.qCounter}>
                Spørgsmål {curIndex + 1}/{questions.length}
              </Text>
              {!reveal && remaining !== null && (
                <View style={[styles.timerChip, remaining <= 5 && styles.timerChipLow]}>
                  <IconClockHour3 size={14} color={remaining <= 5 ? RED : GOLD} />
                  <Text style={[styles.timerText, remaining <= 5 && { color: RED }]}>{mmss(Math.max(0, remaining))}</Text>
                </View>
              )}
            </View>

            <Text style={styles.qPrompt}>{current.prompt}</Text>

            <View style={styles.options}>
              {current.options.map((o) => {
                const isSel = selected === o.id;
                const isCorrect = !!reveal && reveal.correct_option_id === o.id;
                const isWrong = !!reveal && isSel && reveal.correct_option_id !== o.id;
                return (
                  <OptionRow
                    key={o.id}
                    label={o.label}
                    selected={isSel}
                    disabled={!!reveal || remaining === null}
                    correct={isCorrect}
                    wrongPick={isWrong}
                    onPress={reveal ? undefined : () => setSelected(o.id)}
                  />
                );
              })}
            </View>

            {startError ? (
              <>
                <View style={[styles.revealRow, styles.revealZero]}>
                  <Text style={styles.revealLabel}>Kunne ikke starte spørgsmålet. Tjek forbindelsen.</Text>
                </View>
                <Pressable
                  style={styles.primaryBtn}
                  onPress={() => {
                    setStartError(false);
                    setRetryKey((k) => k + 1);
                  }}
                  accessibilityRole="button"
                >
                  <Text style={styles.primaryBtnText}>Prøv igen</Text>
                </Pressable>
              </>
            ) : !reveal ? (
              <Pressable
                style={[styles.primaryBtn, (!selected || remaining === null) && styles.btnDisabled]}
                disabled={!selected || remaining === null}
                onPress={doLock}
                accessibilityRole="button"
              >
                <Text style={styles.primaryBtnText}>Indsend svar</Text>
              </Pressable>
            ) : (
              <>
                <View style={[styles.revealRow, reveal.is_correct ? styles.revealGood : styles.revealZero]}>
                  <Text style={[styles.revealPts, { color: reveal.is_correct ? GREEN : GRAY }]}>
                    {reveal.is_correct ? "+1" : "+0"}
                  </Text>
                  <Text style={styles.revealLabel}>
                    {reveal.is_correct ? "Rigtigt!" : "Forkert"} · {reveal.current_total_score} point i alt
                  </Text>
                </View>
                <Pressable style={styles.primaryBtn} onPress={advance} accessibilityRole="button">
                  <Text style={styles.primaryBtnText}>
                    {curIndex + 1 >= questions.length ? "Se resultat" : "Næste spørgsmål"}
                  </Text>
                </Pressable>
              </>
            )}
          </View>
        )}

        {phase === "done" && (
          <>
            <View style={styles.scoreCard}>
              <Text style={styles.scorePoints}>+{totalPoints}</Text>
              <View>
                <Text style={styles.scoreLabel}>POINT</Text>
                <Text style={styles.scoreSub}>
                  {correctCount} af {questions.length} rigtige
                </Text>
              </View>
            </View>
            <Pressable style={styles.primaryBtn} onPress={() => router.push("/quiz/leaderboard" as never)} accessibilityRole="button">
              <Text style={styles.primaryBtnText}>Se ranglisten</Text>
            </Pressable>
          </>
        )}
      </View>
      </ScrollView>
      {obscured && (
        <View style={styles.obscure}>
          <IconEyeOff size={40} color={CLOUD} />
          <Text style={styles.obscureTitle}>Indhold skjult</Text>
          <Text style={styles.obscureBody}>Bliv på quizzen — indholdet vises igen, når vinduet er i fokus. Tiden kører videre.</Text>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: DARK, _web: { userSelect: "none" } as never },
  obscure: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 32,
    backgroundColor: "rgba(10,7,16,0.98)",
    _web: { position: "fixed", zIndex: 99999, backdropFilter: "blur(16px)" } as never,
  },
  obscureTitle: { fontFamily: "Anton", fontSize: 22, color: CLOUD },
  obscureBody: { fontFamily: "Inter", fontSize: 14, color: GRAY, textAlign: "center", lineHeight: 20, maxWidth: 320 },
  pageContent: { flexGrow: 1, paddingBottom: 90 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: DARK, paddingVertical: 80 },
  inner: { paddingHorizontal: 20, paddingTop: 20, maxWidth: 720, width: "100%", alignSelf: "center" },

  headerWrap: { marginBottom: 18 },
  back: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 16 },
  backText: { fontFamily: "InterSemiBold", fontSize: 13, color: GRAY },
  hero: { width: "100%", height: 170, borderRadius: 16, marginBottom: 16 },
  title: { fontFamily: "Anton", fontSize: 28, color: CLOUD, marginBottom: 8 },
  desc: { fontFamily: "Inter", fontSize: 14, color: GRAY, lineHeight: 22, marginBottom: 16 },

  introCard: { backgroundColor: PANEL, borderWidth: 1, borderColor: BORDER, borderRadius: 14, padding: 16, marginBottom: 18 },
  introText: { fontFamily: "Inter", fontSize: 13.5, color: CLOUD, lineHeight: 20 },

  banner: { backgroundColor: PANEL, borderWidth: 1, borderColor: BORDER, borderRadius: 14, padding: 16, marginBottom: 20 },
  bannerText: { flex: 1, fontFamily: "Inter", fontSize: 13.5, color: CLOUD, lineHeight: 20 },

  qCard: { backgroundColor: PANEL, borderRadius: 16, borderWidth: 1, borderColor: BORDER, padding: 18 },
  qTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 },
  qCounter: { fontFamily: "InterSemiBold", fontSize: 12.5, letterSpacing: 0.4, color: GRAY },
  timerChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(242,201,76,0.1)",
    borderWidth: 1,
    borderColor: "rgba(242,201,76,0.25)",
    borderRadius: 999,
    paddingVertical: 5,
    paddingHorizontal: 11,
  },
  timerChipLow: { backgroundColor: "rgba(248,113,113,0.1)", borderColor: "rgba(248,113,113,0.3)" },
  timerText: { fontFamily: "Anton", fontSize: 14, color: GOLD },
  qPrompt: { fontFamily: "InterSemiBold", fontSize: 17, color: CLOUD, lineHeight: 24, marginBottom: 16 },

  options: { gap: 10, marginBottom: 18 },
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
  optionMark: { width: 22, height: 22, borderRadius: 999, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  optionLabel: { flex: 1, fontFamily: "Inter", fontSize: 14.5, color: GRAY, lineHeight: 20 },

  primaryBtn: { backgroundColor: GOLD, borderRadius: 12, paddingVertical: 14, alignItems: "center", marginTop: 4 },
  btnDisabled: { opacity: 0.45 },
  primaryBtnText: { fontFamily: "Anton", fontSize: 15, color: DARK, letterSpacing: 0.4 },

  revealRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
  },
  revealGood: { backgroundColor: "rgba(74,222,128,0.12)", borderWidth: 1, borderColor: "rgba(74,222,128,0.3)" },
  revealZero: { backgroundColor: "rgba(255,255,255,0.05)", borderWidth: 1, borderColor: BORDER },
  revealPts: { fontFamily: "Anton", fontSize: 26 },
  revealLabel: { fontFamily: "InterSemiBold", fontSize: 13.5, color: CLOUD },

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
});
