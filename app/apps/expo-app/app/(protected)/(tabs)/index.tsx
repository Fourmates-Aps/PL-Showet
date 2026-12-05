import { useEffect, useState } from "react";
// eslint-disable-next-line no-restricted-imports -- native home styles RN primitives directly (twin of index.web.tsx).
import { Image, Linking, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { router } from "expo-router";
import { IconArrowRight, IconX } from "@tabler/icons-react-native";
import { useUserProfile, useUserProfileId } from "@/api/profile";
import { useFixturesLatestRound, useFixturesMatchdays } from "@/api/fixtures";
import { useCurrentDraw } from "@/api/draws";
import { BrandedLoader } from "@/components/BrandedLoader";
import { Fixture } from "@/components/fixtures/Fixture";
import { imageSource } from "@/utils/staticAssets";

// Destinations not yet wired — fill these in to light up the tile/button.
const LINKS = {
  playerVote: "/hairplant", // banner → hairplant partner page
  events: "/events", // Events tile → events page
};

// Hairplant partner banner assets (real media; cut-out via rembg, official wordmark from hairplant.dk).
const HOSTS_CUTOUT = "/images/hairplant/hosts-cutout.png";
const HAIRPLANT_LOGO = "/images/hairplant/hairplant-wordmark-white.png";
const HP_STADIUM = "/images/hairplant/stadium.jpg";
// Hairplant partner brand palette (sampled from their mockup / hairplant.dk).
const HP_DARK = "#1E3233";
const HP_OLIVE = "#DADC9D";
const HP_BORDER = "rgba(218,220,157,0.3)";

const openHref = (href: string) => {
  if (!href) return;
  if (href.startsWith("/")) router.push(href as never);
  else Linking.openURL(href);
};

type Feature = { key: string; label: string; img: string; href: string };
const FEATURES: Feature[] = [
  { key: "podcasts", label: "Podcasts", img: "/images/app/feat-podcasts.jpg", href: "/podcasts" },
  { key: "rejser", label: "Rejser", img: "/images/app/feat-rejser.jpg", href: "/rejser" },
  { key: "shop", label: "Shop", img: "/images/app/feat-shop.jpg", href: "/shop" },
  { key: "events", label: "Events", img: "/images/app/feat-events.jpg", href: LINKS.events },
  { key: "lodtraekninger", label: "Lodtrækninger", img: "/images/hairplant/jerseys.png", href: "/lykkehjul" },
  { key: "rabatter", label: "Rabatter", img: "/images/app/become-member-3.jpg", href: "/rabatkoder" },
];

const FeatureTile = ({ feature, size }: { feature: Feature; size: { width: number; height: number } }) => {
  const soon = !feature.href;
  return (
    <Pressable style={[styles.tile, { width: size.width, height: size.height }, soon && styles.tileSoon]} disabled={soon} onPress={() => openHref(feature.href)} accessibilityRole="button">
      <Image source={imageSource(feature.img)} style={styles.tileImg} resizeMode="cover" />
      <LinearGradient colors={["rgba(10,7,16,0.12)", "rgba(10,7,16,0.5)", "rgba(10,7,16,0.12)"]} locations={[0, 0.5, 1]} style={styles.tileScrim} />
      <View style={styles.tileFoot}>
        <Text style={styles.tileLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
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

const CountdownBar = ({ target, title, onClose }: { target: number; title: string; onClose: () => void }) => {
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
    /* The whole bar links to the draw it counts down to. A strip that says
       "naeste lodtraekning" and does nothing when tapped reads as broken; the
       close button is nested, so RN hands its press to the inner Pressable and
       this one never fires. */
    <Pressable
      style={styles.cdBar}
      onPress={() => router.push("/lykkehjul")}
      accessibilityRole="button"
      accessibilityLabel={`Naeste lodtraekning: ${title}. Aabn lodtraekninger.`}
    >
      <Text style={styles.cdTime}>{ms <= 0 ? "TRÆKKES SNART" : `${d}D ${pad(h)}T ${pad(m)}M ${pad(s)}S`}</Text>
      <Text style={styles.cdLabel} numberOfLines={1}>
        NÆSTE LODTRÆKNING: {title}
      </Text>
      <Pressable style={styles.cdClose} onPress={onClose} accessibilityLabel="Luk">
        <IconX size={18} color={INK} strokeWidth={2.5} />
      </Pressable>
    </Pressable>
  );
};

export default function Home() {
  const { width } = useWindowDimensions();
  const isWide = width >= 700;

  // Explicit 2-col tile sizing from the measured width. Must match `inner`'s
  // paddingHorizontal (20, or 40 when wide → maxWidth 1100) and `grid`'s 12 gap.
  const gridPad = isWide ? 40 : 20;
  const gridWidth = Math.min(width, isWide ? 1100 : width) - gridPad * 2;
  const tileW = Math.floor((gridWidth - 12) / 2);
  const tileSize = { width: tileW, height: Math.floor(tileW / 1.05) };

  const { data: profile, isLoading } = useUserProfile();
  const { data: round } = useFixturesLatestRound();
  const { data: currentDraw } = useCurrentDraw();

  const userId = useUserProfileId();
  const { data: matchdays = [] } = useFixturesMatchdays({
    roundNumber: round?.number,
    seasonId: round?.season_id,
    userId,
  });
  // Home teaser: first matches of the round (3 on wide, 2 on phone), non-interactive (whole card → Fixtures).
  const previewMatches = matchdays.flatMap(([, day]) => day).slice(0, isWide ? 3 : 2);

  const [drawClosed, setDrawClosed] = useState(false);

  if (isLoading) {
    return (
      <View style={[styles.page, styles.loadingPage]}>
        <BrandedLoader size={84} label="Henter din profil" />
      </View>
    );
  }
  const drawTime = currentDraw?.prize?.draw_time;
  const drawTitle = currentDraw?.prize?.title ?? "Ugentlig lodtrækning";

  return (
    <View style={styles.page}>
      <ScrollView style={styles.page} contentContainerStyle={styles.pageContent} showsVerticalScrollIndicator={false}>
        <View style={[styles.inner, isWide && styles.innerWide]}>
          {/* Fixtures hero — top 3 match bars only, whole card redirects to Fixtures */}
          <Pressable style={styles.hero} onPress={() => router.push("/fixtures" as never)} accessibilityRole="button">
            {previewMatches.length > 0 ? (
              <View style={styles.previewWrap}>
                <View pointerEvents="none" style={styles.preview}>
                  {previewMatches.map((f) => (
                    <View key={f.id} style={styles.matchRow}>
                      <Fixture match={f} userId={userId} isOverview />
                    </View>
                  ))}
                </View>
                <BlurView intensity={12} tint="dark" style={StyleSheet.absoluteFill} pointerEvents="none" />
              </View>
            ) : (
              <Text style={styles.heroEmpty}>Gæt resultaterne i denne runde og saml point.</Text>
            )}
            <View pointerEvents="none" style={styles.heroCtaWrap}>
              <View style={styles.heroCta}>
                <Text style={styles.heroCtaText}>Spil Fixtures</Text>
              </View>
            </View>
          </Pressable>

          {/* Hairplant sponsor vote banner — pitch card + cut-out hosts (platform gold/dark) */}
          <Pressable style={styles.vote} onPress={() => openHref(LINKS.playerVote)} disabled={!LINKS.playerVote} accessibilityRole="button">
            <View style={styles.voteBg} pointerEvents="none">
              <Image source={imageSource(HP_STADIUM)} style={StyleSheet.absoluteFill} resizeMode="cover" />
              <LinearGradient colors={["rgba(39,68,63,0.86)", "rgba(21,40,42,0.93)"]} style={StyleSheet.absoluteFill} />
              <LinearGradient
                colors={["rgba(218,220,157,0.16)", "rgba(218,220,157,0)"]}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 0.7 }}
                style={StyleSheet.absoluteFill}
              />
            </View>
            <Image source={imageSource(HOSTS_CUTOUT)} style={[styles.voteHosts, isWide && styles.voteHostsWide]} resizeMode="contain" />
            <View style={styles.voteBody}>
              <Text style={[styles.voteTitle, isWide && styles.voteTitleWide]}>
                STEM PÅ{"\n"}
                <Text style={styles.voteAccent}>UGENS SPILLER</Text>
                {"\n"}I PL & VIND PRÆMIER!
              </Text>
              <View style={styles.voteCtaRow}>
                <View style={styles.voteCta}>
                  <Text style={styles.voteCtaText}>{LINKS.playerVote ? "STEM NU" : "ÅBNER SNART"}</Text>
                </View>
                <Image source={imageSource(HAIRPLANT_LOGO)} style={styles.voteLogo} resizeMode="contain" />
              </View>
            </View>
          </Pressable>

          {/* PL-Quizzen */}
          <Pressable style={styles.quiz} onPress={() => router.push("/quiz" as never)} accessibilityRole="button">
            <Text style={styles.quizText}>PL-Quizzen</Text>
            <IconArrowRight size={20} color={INK} />
          </Pressable>

          {/* Features */}
          <View style={styles.section}>
            <View style={styles.grid}>
              {FEATURES.map((f) => (
                <FeatureTile key={f.key} feature={f} size={tileSize} />
              ))}
            </View>
          </View>

          {/* Secondary */}
          <View style={styles.pills}>
            <Pressable style={[styles.pill, styles.pillGold]} onPress={() => router.push("/medlemskort" as never)}>
              <Text style={[styles.pillText, styles.pillTextGold]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                Medlemskort
              </Text>
            </Pressable>
            <Pressable style={styles.pill} onPress={() => router.push("/settings" as never)}>
              <Text style={styles.pillText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                Indstillinger
              </Text>
            </Pressable>
            <Pressable style={styles.pill} onPress={() => router.push("/settings/subscription" as never)}>
              <Text style={styles.pillText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                Abonnement
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      {!!drawTime && !drawClosed && <CountdownBar target={new Date(drawTime).getTime()} title={drawTitle} onClose={() => setDrawClosed(true)} />}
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

const CARD_SHADOW = { shadowColor: "#000", shadowOffset: { width: 0, height: 14 }, shadowOpacity: 0.45, shadowRadius: 24, elevation: 10 };
const GOLD_SHADOW = { shadowColor: GOLD, shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.4, shadowRadius: 20, elevation: 8 };

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: INK },
  loadingPage: { alignItems: "center", justifyContent: "center", minHeight: 400 },
  pageContent: { paddingBottom: 80 },
  inner: { paddingHorizontal: 20, paddingTop: 20, gap: 20 },
  innerWide: { maxWidth: 1100, width: "100%", alignSelf: "center", paddingHorizontal: 40, paddingTop: 28, gap: 24 },

  hero: {
    backgroundColor: "rgba(20,15,30,0.22)",
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    borderRadius: 20,
    padding: 20,
    gap: 10,
    ...CARD_SHADOW,
  },
  heroHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  heroKicker: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 1.4, color: GOLD },
  heroEmpty: { fontFamily: "Inter", fontSize: 14, color: MUTED, lineHeight: 21, paddingVertical: 4 },

  // Top-3 preview — BlurView overlay turns the bars into a soft backdrop.
  previewWrap: { position: "relative", overflow: "hidden", borderRadius: 12 },
  preview: { gap: 10 },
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
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 24,
    ...GOLD_SHADOW,
  },
  heroCtaText: { fontFamily: "Anton", fontSize: 15, letterSpacing: 0.6, color: GOLD, textTransform: "uppercase" },
  heroNote: { fontFamily: "Inter", fontSize: 13, color: MUTED },

  vote: {
    position: "relative",
    minHeight: 160,
    borderWidth: 1,
    borderColor: HP_BORDER,
    borderRadius: 18,
    ...CARD_SHADOW,
  },
  voteBg: { ...StyleSheet.absoluteFillObject, borderRadius: 18, overflow: "hidden", backgroundColor: HP_DARK },
  voteHosts: { position: "absolute", right: 2, bottom: 0, height: 186, width: 168, zIndex: 1 },
  voteHostsWide: { right: 20, height: 224, width: 202 },
  voteBody: { flex: 1, gap: 14, padding: 22, justifyContent: "center", zIndex: 2, maxWidth: "58%" },
  voteTitle: { fontFamily: "Anton", fontSize: 20, lineHeight: 23, letterSpacing: 0.3, color: CLOUD, textTransform: "uppercase" },
  voteTitleWide: { fontSize: 26, lineHeight: 29 },
  voteAccent: { color: HP_OLIVE },
  voteCtaRow: { flexDirection: "row", alignItems: "center", gap: 16 },
  voteCta: { backgroundColor: HP_OLIVE, borderRadius: 999, paddingVertical: 11, paddingHorizontal: 26 },
  voteCtaText: { fontFamily: "Anton", fontSize: 14, letterSpacing: 0.6, color: HP_DARK },
  voteLogo: { width: 72, height: 20 },

  quiz: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    backgroundColor: GOLD,
    borderRadius: 16,
    paddingVertical: 20,
    ...GOLD_SHADOW,
  },
  quizText: { fontFamily: "Anton", fontSize: 24, letterSpacing: 1, color: INK },

  section: { gap: 4 },
  grid: { flexDirection: "row", flexWrap: "wrap", alignContent: "flex-start", gap: 12 },
  tile: {
    // width + height are set inline from measured screen width (see Home). No
    // percentage width and NO aspectRatio here: aspectRatio on wrapped flex items
    // makes Yoga over-measure the grid's height on native → a phantom gap below
    // the grid. Explicit pixel sizes give the grid a deterministic height.
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: SLATE,
    justifyContent: "center",
    ...CARD_SHADOW,
  },
  tileSoon: {},
  tileImg: { ...StyleSheet.absoluteFillObject, width: "100%", height: "100%" },
  tileScrim: { ...StyleSheet.absoluteFillObject },
  tileFoot: { ...StyleSheet.absoluteFillObject, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, padding: 16, zIndex: 2 },
  tileLabel: {
    fontFamily: "Anton",
    fontSize: 23,
    color: CLOUD,
    letterSpacing: 0.5,
    textTransform: "uppercase",
    textAlign: "center",
    textShadowColor: "rgba(0,0,0,0.9)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 12,
  },
  soonTag: { backgroundColor: "rgba(0,0,0,0.5)", borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 },
  soonTagText: { fontFamily: "InterSemiBold", fontSize: 9, letterSpacing: 0.4, color: CLOUD },

  pills: { flexDirection: "row", gap: 8 },
  pill: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 10,
  },
  pillGold: { backgroundColor: GOLD, borderColor: GOLD },
  pillText: { fontFamily: "InterSemiBold", fontSize: 13, color: GOLD, letterSpacing: 0.2, textAlign: "center" },
  pillTextGold: { color: INK },

  cdBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    backgroundColor: GOLD,
    paddingVertical: 12,
    paddingHorizontal: 20,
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
