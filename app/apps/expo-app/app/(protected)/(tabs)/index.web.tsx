import { useEffect, useState } from "react";
// eslint-disable-next-line no-restricted-imports -- web home styles RN primitives directly (matches sibling web screens).
import { Image, Linking, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { IconArrowRight, IconPlayerPlayFilled, IconX } from "@tabler/icons-react-native";
import { useUserProfile, useUserProfileId } from "@/api/profile";
import { useIsMember } from "@/utils/useUserProfile";
import { useFixturesActiveSeasonId, useFixturesLatestRound, useFixturesStats, useFixturesMatchdays } from "@/api/fixtures";
import { useCurrentDraw } from "@/api/draws";
import { BrandedLoader } from "@/components/BrandedLoader";
import { Fixture } from "@/components/fixtures/Fixture";
import { getWeekdayTitle } from "@/components/fixtures/getWeekdayTitle";
import { webAsset } from "@/utils/webAsset";

// Destinations not yet wired — fill these in to light up the tile/button.
const LINKS = {
  playerVote: "", // "Stem nu" → hairplant player-of-the-week vote (route/URL, coming)
  events: "", // Events tile → events page (route or URL)
};

// Placeholder media from the existing platform; swap for final/hairplant assets later.
const HAIRPLANT_IMG = "/images/app/2025-08-14-transfer-showet.jpeg";

const DESKTOP = 900; // matches the shell's sidebar breakpoint
const SIDEBAR_W = 256; // shell sidebar width — the sticky bar clears it on desktop

const openHref = (href: string) => {
  if (!href) return;
  if (href.startsWith("/")) router.push(href as never);
  else Linking.openURL(href);
};

type Feature = { key: string; label: string; img: string; href: string };
const FEATURES: Feature[] = [
  { key: "podcasts", label: "Podcasts", img: "/images/app/2025-08-14-transfer-showet.jpeg", href: "/podcasts" },
  { key: "rejser", label: "Rejser", img: "/images/app/plane-sunset.jpg", href: "/rejser" },
  { key: "shop", label: "Shop", img: "/images/pls-fits.png", href: "/shop" },
  { key: "events", label: "Events", img: "/images/team.jpg", href: LINKS.events },
  { key: "lodtraekninger", label: "Lodtrækninger", img: "/images/app/mystery-box-alt.jpg", href: "/lykkehjul" },
  { key: "rabatter", label: "Rabatter", img: "/images/oldirishpub.png", href: "/rabatkoder" },
];

const FeatureTile = ({ feature, desktop }: { feature: Feature; desktop: boolean }) => {
  const soon = !feature.href;
  return (
    <Pressable
      style={[styles.tile, desktop ? styles.tileDesktop : styles.tileMobile, soon && styles.tileSoon]}
      disabled={soon}
      onPress={() => openHref(feature.href)}
      accessibilityRole="button"
    >
      <Image source={{ uri: webAsset(feature.img) }} style={styles.tileImg} resizeMode="cover" />
      <LinearGradient colors={["rgba(10,7,16,0.1)", "rgba(10,7,16,0.55)", "rgba(10,7,16,0.94)"]} style={styles.tileScrim} />
      <View style={styles.tileFoot}>
        <Text style={styles.tileLabel} numberOfLines={2}>
          {feature.label}
        </Text>
        {soon && (
          <View style={styles.soonTag}>
            <Text style={styles.soonTagText}>Snart</Text>
          </View>
        )}
      </View>
    </Pressable>
  );
};

const pad = (n: number) => String(n).padStart(2, "0");

const CountdownBar = ({ target, title, offset, onClose }: { target: number; title: string; offset: number; onClose: () => void }) => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const ms = target - now;
  const d = Math.floor(ms / 86_400_000);
  const h = Math.floor((ms % 86_400_000) / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  return (
    <View style={[styles.cdBar, { left: offset }]}>
      <Text style={styles.cdTime}>{ms <= 0 ? "TRÆKKES SNART" : `${d}D ${pad(h)}T ${pad(m)}M ${pad(s)}S`}</Text>
      <Text style={styles.cdLabel} numberOfLines={1}>
        NÆSTE LODTRÆKNING: {title}
      </Text>
      <Pressable style={styles.cdClose} onPress={onClose} accessibilityLabel="Luk">
        <IconX size={18} color={INK} strokeWidth={2.5} />
      </Pressable>
    </View>
  );
};

export default function Home() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= DESKTOP;

  const { data: profile, isLoading } = useUserProfile();
  const isMember = useIsMember();
  const { data: seasonId } = useFixturesActiveSeasonId();
  const { data: round } = useFixturesLatestRound();
  const { data: stats } = useFixturesStats({ userId: profile?.id ?? null, seasonId });
  const { data: currentDraw } = useCurrentDraw();

  const userId = useUserProfileId();
  const { data: matchdays = [] } = useFixturesMatchdays({
    roundNumber: round?.number,
    seasonId: round?.season_id,
    userId,
  });
  // Home teaser: first 3 matches of the round, non-interactive (whole card → Fixtures).
  const previewMatches = matchdays.flatMap(([, day]) => day).slice(0, 3);

  const [drawClosed, setDrawClosed] = useState(false);

  if (isLoading) {
    return (
      <View style={[styles.page, styles.loadingPage]}>
        <BrandedLoader size={84} label="Henter din profil" />
      </View>
    );
  }

  const firstName = (profile?.public_name || profile?.full_name || "ven").trim().split(/\s+/)[0];
  const latest = stats?.[0];
  const roundNo = round?.number;
  const drawTime = currentDraw?.prize?.draw_time;
  const drawTitle = currentDraw?.prize?.title ?? "Ugentlig lodtrækning";

  return (
    <View style={styles.page}>
      <ScrollView style={styles.page} contentContainerStyle={styles.pageContent} showsVerticalScrollIndicator={false}>
        <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
          <Text style={styles.hi}>Hej {firstName}</Text>

          {/* Fixtures hero — top 3 matches, whole card redirects to Fixtures */}
          <Pressable style={styles.hero} onPress={() => router.push("/fixtures" as never)} accessibilityRole="button">
            <View style={styles.heroHead}>
              <Text style={styles.heroKicker}>{roundNo != null ? `RUNDE ${roundNo} · FIXTURES` : "FIXTURES"}</Text>
              <IconArrowRight size={16} color={GOLD} />
            </View>
            {previewMatches.length > 0 ? (
              <>
                <View style={styles.matchdayHeader}>
                  <View style={styles.matchdayLine} />
                  <Text style={styles.matchdayTitle}>{getWeekdayTitle(new Date(previewMatches[0].starts_at), previewMatches.length)}</Text>
                  <View style={styles.matchdayLine} />
                </View>
                <View pointerEvents="none" style={styles.preview}>
                  {previewMatches.map((f) => (
                    <View key={f.id} style={styles.matchRow}>
                      <Fixture match={f} userId={userId} isOverview />
                    </View>
                  ))}
                </View>
              </>
            ) : (
              <Text style={styles.heroEmpty}>Gæt resultaterne i denne runde og saml point.</Text>
            )}
            <View pointerEvents="none" style={styles.heroCtaWrap}>
              <View style={styles.heroCta}>
                <IconPlayerPlayFilled size={15} color={GOLD} />
                <Text style={styles.heroCtaText}>Spil Fixtures</Text>
              </View>
            </View>
            {isMember && latest?.points != null && (
              <Text style={styles.heroNote}>
                Du har {latest.points} point i runden{latest.rank != null ? ` — placering #${latest.rank}` : ""}.
              </Text>
            )}
          </Pressable>

          {/* Hairplant sponsor vote banner (platform gold/dark theme) */}
          <Pressable style={styles.vote} onPress={() => openHref(LINKS.playerVote)} disabled={!LINKS.playerVote} accessibilityRole="button">
            <View style={styles.voteBody}>
              <Text style={styles.voteKicker}>UGENS & MÅNEDENS SPILLER</Text>
              <Text style={styles.voteTitle}>Stem i PL — og vind præmier</Text>
              <Text style={styles.voteSub}>Vær med til at kåre spillerne. I samarbejde med hairplant.</Text>
              <View style={styles.voteCta}>
                <Text style={styles.voteCtaText}>{LINKS.playerVote ? "Stem nu" : "Åbner snart"}</Text>
              </View>
            </View>
            <View style={styles.voteArt}>
              <Image source={{ uri: webAsset(HAIRPLANT_IMG) }} style={styles.voteImg} resizeMode="cover" />
              <LinearGradient
                colors={["rgba(20,15,30,0.85)", "rgba(20,15,30,0)"]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.voteArtScrim}
              />
            </View>
          </Pressable>

          {/* PL-Quizzen */}
          <Pressable style={styles.quiz} onPress={() => router.push("/quiz" as never)} accessibilityRole="button">
            <Text style={styles.quizText}>PL-Quizzen</Text>
            <IconArrowRight size={20} color={INK} />
          </Pressable>

          {/* Features */}
          <View style={styles.section}>
            <Text style={styles.sectionKicker}>Udforsk</Text>
            <Text style={styles.sectionTitle}>Alle funktioner</Text>
            <View style={styles.grid}>
              {FEATURES.map((f) => (
                <FeatureTile key={f.key} feature={f} desktop={isDesktop} />
              ))}
            </View>
          </View>

          {/* Secondary */}
          <View style={styles.pills}>
            <Pressable style={[styles.pill, styles.pillGold]} onPress={() => router.push("/medlemskort" as never)}>
              <Text style={[styles.pillText, styles.pillTextGold]}>Medlemskort</Text>
            </Pressable>
            <Pressable style={styles.pill} onPress={() => router.push("/settings" as never)}>
              <Text style={styles.pillText}>Indstillinger</Text>
            </Pressable>
            <Pressable style={styles.pill} onPress={() => router.push("/settings/subscription" as never)}>
              <Text style={styles.pillText}>Abonnement</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      {!!drawTime && !drawClosed && (
        <CountdownBar
          target={new Date(drawTime).getTime()}
          title={drawTitle}
          offset={isDesktop ? SIDEBAR_W : 0}
          onClose={() => setDrawClosed(true)}
        />
      )}
    </View>
  );
}

const INK = "#0E0A16";
const SLATE = "#171320";
const GOLD = "#E8C65A";
const CLOUD = "#F5F3F8";
const MUTED = "#9A93A6";
const BORDER = "rgba(255,255,255,0.08)";
const GOLD_BORDER = "rgba(232,198,90,0.38)";

// Cross-platform elevation: shadow* / elevation drive native; _web.boxShadow drives web.
const CARD_SHADOW = { shadowColor: "#000", shadowOffset: { width: 0, height: 14 }, shadowOpacity: 0.45, shadowRadius: 24, elevation: 10 };
const GOLD_SHADOW = { shadowColor: GOLD, shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.4, shadowRadius: 20, elevation: 8 };

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: INK },
  loadingPage: { alignItems: "center", justifyContent: "center", minHeight: 400 },
  pageContent: { flexGrow: 1, paddingBottom: 96 },
  inner: { paddingHorizontal: 20, paddingTop: 20, gap: 20 },
  innerDesktop: { maxWidth: 1100, width: "100%", alignSelf: "center", paddingHorizontal: 40, paddingTop: 28, gap: 24 },

  hi: { fontFamily: "Anton", fontSize: 26, color: CLOUD, letterSpacing: 0.3 },

  // Fixtures hero
  hero: {
    backgroundColor: "rgba(20,15,30,0.22)",
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    borderRadius: 20,
    padding: 20,
    gap: 10,
    ...CARD_SHADOW,
    _web: { cursor: "pointer" as never, boxShadow: "0 0 0 1px rgba(232,198,90,0.12), 0 24px 54px -18px rgba(0,0,0,0.9)" as never },
  },
  heroHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  heroKicker: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 1.4, color: GOLD },
  heroEmpty: { fontFamily: "Inter", fontSize: 14, color: MUTED, lineHeight: 21, paddingVertical: 4 },

  // Top-3 preview — blurred backdrop behind the floating CTA.
  preview: { gap: 10, _web: { filter: "blur(2.5px)" as never } },
  matchdayHeader: { flexDirection: "row", alignItems: "center", gap: 14, marginTop: 2, marginBottom: 12 },
  matchdayLine: { flex: 1, height: 1, backgroundColor: BORDER },
  matchdayTitle: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 1.5, color: MUTED, textTransform: "uppercase" },
  matchRow: { marginBottom: 10 },

  // Floating CTA — centered overlay over the match bars (whole card still redirects).
  heroCtaWrap: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center", zIndex: 5 },
  heroCta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "rgba(10,7,16,0.92)",
    borderWidth: 1.5,
    borderColor: GOLD,
    borderRadius: 999,
    paddingVertical: 11,
    paddingHorizontal: 24,
    ...GOLD_SHADOW,
    _web: { boxShadow: "0 10px 30px -8px rgba(0,0,0,0.9), 0 0 0 4px rgba(10,7,16,0.6)" as never },
  },
  heroCtaText: { fontFamily: "Anton", fontSize: 15, letterSpacing: 0.6, color: GOLD, textTransform: "uppercase" },
  heroNote: { fontFamily: "Inter", fontSize: 13, color: MUTED },

  // Hairplant vote banner (gold/dark)
  vote: {
    flexDirection: "row",
    minHeight: 150,
    backgroundColor: "#140F1E",
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    borderRadius: 18,
    overflow: "hidden",
    ...CARD_SHADOW,
    _web: { cursor: "pointer" as never, boxShadow: "0 20px 46px -20px rgba(0,0,0,0.85)" as never },
  },
  voteBody: { flex: 1, gap: 7, padding: 22, justifyContent: "center", zIndex: 2, maxWidth: 520 },
  voteKicker: { fontFamily: "InterSemiBold", fontSize: 10, letterSpacing: 1.4, color: GOLD },
  voteTitle: { fontFamily: "Anton", fontSize: 23, lineHeight: 27, color: CLOUD },
  voteSub: { fontFamily: "Inter", fontSize: 13, lineHeight: 19, color: MUTED },
  voteCta: { alignSelf: "flex-start", backgroundColor: GOLD, borderRadius: 999, paddingVertical: 10, paddingHorizontal: 22, marginTop: 6 },
  voteCtaText: { fontFamily: "Anton", fontSize: 14, letterSpacing: 0.4, color: INK },
  voteArt: { position: "absolute", top: 0, bottom: 0, right: 0, width: "44%" },
  voteImg: { width: "100%", height: "100%" },
  voteArtScrim: { position: "absolute", top: 0, bottom: 0, left: 0, width: "55%" },

  // PL-Quizzen
  quiz: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    backgroundColor: GOLD,
    borderRadius: 16,
    paddingVertical: 20,
    ...GOLD_SHADOW,
    _web: { cursor: "pointer" as never, boxShadow: "0 18px 42px -14px rgba(232,198,90,0.55)" as never },
  },
  quizText: { fontFamily: "Anton", fontSize: 24, letterSpacing: 1, color: INK },

  // Features (photo tiles)
  section: { gap: 4 },
  sectionKicker: { fontFamily: "InterSemiBold", fontSize: 10, letterSpacing: 1.4, color: GOLD },
  sectionTitle: { fontFamily: "Anton", fontSize: 22, color: CLOUD, marginBottom: 12 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  tile: {
    aspectRatio: 1.05,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: SLATE,
    justifyContent: "flex-end",
    ...CARD_SHADOW,
    _web: { cursor: "pointer" as never, boxShadow: "0 16px 34px -18px rgba(0,0,0,0.8)" as never },
  },
  tileMobile: { flexBasis: "47%", flexGrow: 1, minWidth: 150 },
  tileDesktop: { flexBasis: "31%", flexGrow: 1, minWidth: 220 },
  tileSoon: { _web: { cursor: "default" as never } },
  tileImg: { ...StyleSheet.absoluteFillObject, width: "100%", height: "100%" },
  tileScrim: { ...StyleSheet.absoluteFillObject },
  tileFoot: { flexDirection: "row", alignItems: "center", gap: 8, padding: 16, zIndex: 2 },
  tileLabel: { fontFamily: "Anton", fontSize: 21, color: CLOUD, letterSpacing: 0.4, textTransform: "uppercase" },
  soonTag: { backgroundColor: "rgba(0,0,0,0.5)", borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 },
  soonTagText: { fontFamily: "InterSemiBold", fontSize: 9, letterSpacing: 0.4, color: CLOUD },

  // Secondary pills
  pills: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  pill: {
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    borderRadius: 999,
    paddingVertical: 12,
    paddingHorizontal: 24,
    _web: { cursor: "pointer" as never },
  },
  pillGold: { backgroundColor: GOLD, borderColor: GOLD },
  pillText: { fontFamily: "InterSemiBold", fontSize: 13.5, color: GOLD, letterSpacing: 0.3 },
  pillTextGold: { color: INK },

  // Countdown bar (clears the sidebar on desktop via `offset`)
  cdBar: {
    position: "absolute",
    right: 0,
    bottom: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    backgroundColor: GOLD,
    paddingVertical: 12,
    paddingHorizontal: 20,
    _web: { position: "fixed" as never, boxShadow: "0 -8px 24px rgba(0,0,0,0.4)" as never },
  },
  cdTime: { fontFamily: "Anton", fontSize: 15, letterSpacing: 0.5, color: INK },
  cdLabel: { flex: 1, fontFamily: "InterSemiBold", fontSize: 12.5, letterSpacing: 0.5, color: "rgba(14,10,22,0.82)" },
  cdClose: {
    width: 30,
    height: 30,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: "rgba(14,10,22,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
});
