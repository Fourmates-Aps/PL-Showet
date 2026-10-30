import { useCallback, useMemo, useState } from "react";
// eslint-disable-next-line no-restricted-imports -- native command center mirrors the web home, which styles RN primitives directly.
import { Image, Platform, Pressable, RefreshControl, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { router } from "expo-router";
import {
  IconArrowRight,
  IconBallFootball,
  IconBrain,
  IconChartBar,
  IconChevronRight,
  IconGift,
  IconHeadphones,
  IconId,
  IconLock,
  IconPlane,
  IconPlayerPlayFilled,
  IconShoppingBag,
  IconTag,
  IconUsers,
} from "@tabler/icons-react-native";
import throttle from "lodash.throttle";
import Constants from "expo-constants";
import { useUpdates } from "expo-updates";
import semver from "semver";
import { useContent } from "@/api/content";
import { useCurrentDraw, useParticipantCount } from "@/api/draws";
import { useFixturesActiveSeasonId, useFixturesLatestRound, useFixturesMatchdays, useFixturesStats } from "@/api/fixtures";
import { useProfile, useUserProfile, useUserProfileId } from "@/api/profile";
import { useIsMember } from "@/utils/useUserProfile";
import { useConfig } from "@/utils/useConfig";
import { openStoreUrl } from "@/utils/openStoreUrl";
import { useMediaPlayer } from "@/components/mediaPlayer/useMediaPlayer";
import { BrandedLoader } from "@/components/BrandedLoader";
import { Button } from "@/components/Button";
import { Message } from "@/components/Message";
import { MembershipCard } from "@/components/member/MembershipCard";
import { Text as ThemedText } from "@/components/text/Text";
import { Collection, Episode, TimelineContent } from "@/types/Content";
import { formatTime } from "@/utils/formatTime";
import { episodeImage } from "@/utils/muxImage";

/**
 * The signed-in home screen — the native twin of the web "daily command center"
 * (`index.web.tsx`): a greeting, the membership card / join CTA, a live KPI row,
 * the Fixtures + Lodtrækning modules, every feature, then podcasts (secondary).
 *
 * Four things carry over from the previous native home because they have no web
 * counterpart and dropping them would be a regression, not a match:
 *   • the update banner (OTA restart notice + the store prompt from
 *     `config.minimumRecommendedVersion`),
 *   • pull-to-refresh,
 *   • the fetch-failure retry state,
 *   • the Fixtures cache prefetch.
 * All four are invisible in the happy path, so the screen reads like the site.
 *
 * Two native-specific choices differ from the web file on purpose:
 *   • Members keep the full `MembershipCard` (tap → player profile) in place of
 *     the web's slim "membership strip" — the site has no such component.
 *   • Tapping an episode loads it into the dock (`mediaPlayer.load`) rather than
 *     routing to `/episode/[id]`: the sheet lives in the signed-in shell, so
 *     leaving the shell would hide playback.
 */

const REFRESH_INTERVAL = __DEV__ ? 1000 : 10000; /* 10 seconds, 1 for dev */

// ── Type helpers ──────────────────────────────────────────
const isEpisode = (item: TimelineContent): item is Episode => "playback_id" in item && !("episodes" in item);
const isCollection = (item: TimelineContent): item is Collection => "episodes" in item;

const episodeThumb = (ep?: Episode): string => (ep ? (episodeImage(ep, { time: 0, ext: "png" }) ?? "") : "");

const episodeDate = (iso?: string): string => (iso ? new Date(iso).toLocaleDateString("da-DK", { day: "numeric", month: "short" }) : "");

const nextDrawLabel = (drawTime?: string): string =>
  drawTime ? new Date(drawTime).toLocaleDateString("da-DK", { weekday: "short", day: "numeric", month: "short" }) : "Snart";

const recentEpisodes = (items: TimelineContent[]): Episode[] => {
  const flat: Episode[] = [];
  const seen = new Set<number>();
  for (const item of items) {
    if (isCollection(item)) {
      for (const ep of item.episodes) {
        if (seen.has(ep.id)) continue;
        seen.add(ep.id);
        flat.push(ep);
      }
    } else if (isEpisode(item) && !seen.has(item.id)) {
      seen.add(item.id);
      flat.push(item);
    }
  }
  return flat.sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
};

// ── Feature catalogue ─────────────────────────────────────
type Feature = { key: string; Icon: typeof IconTag; title: string; sub: string; href: string };

const FEATURES: Feature[] = [
  { key: "podcasts", Icon: IconHeadphones, title: "Podcasts", sub: "Lyt til afsnit & serier", href: "/podcasts" },
  { key: "fixtures", Icon: IconBallFootball, title: "Fixtures", sub: "Gæt resultater & vind", href: "/fixtures" },
  { key: "quiz", Icon: IconBrain, title: "Quiz", sub: "Svar rigtigt & saml point", href: "/quiz" },
  { key: "stillingen", Icon: IconChartBar, title: "Stillingen", sub: "Se den samlede placering", href: "/fixtures/leaderboard" },
  { key: "venneligaer", Icon: IconUsers, title: "Venneligaer", sub: "Dyst mod dine venner", href: "/fixtures/league" },
  { key: "lykkehjul", Icon: IconGift, title: "Lodtrækninger", sub: "Ugentlige præmier", href: "/lykkehjul" },
  { key: "rabatkoder", Icon: IconTag, title: "Rabatkoder", sub: "Eksklusive medlemsrabatter", href: "/rabatkoder" },
  { key: "rejser", Icon: IconPlane, title: "Rejser", sub: "Book til medlemspris", href: "/rejser" },
  { key: "shop", Icon: IconShoppingBag, title: "Shop", sub: "Officiel merchandise", href: "/shop" },
  { key: "medlemskort", Icon: IconId, title: "Medlemskort", sub: "Dit digitale kort", href: "/medlemskort" },
];

// ── Reusable blocks ───────────────────────────────────────
const SectionHeader = ({ kicker, title, href }: { kicker: string; title: string; href?: string }) => (
  <View style={styles.sectionHeaderRow}>
    <View>
      <Text style={styles.sectionKicker}>{kicker}</Text>
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
    {!!href && (
      <Pressable style={styles.seeAll} onPress={() => router.push(href as never)}>
        <Text style={styles.seeAllText}>Se alle</Text>
        <IconArrowRight size={14} color={GOLD} />
      </Pressable>
    )}
  </View>
);

const KpiTile = ({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent?: boolean }) => (
  <View style={styles.kpi}>
    <Text style={styles.kpiLabel}>{label}</Text>
    <Text style={[styles.kpiValue, accent && styles.kpiValueAccent]} numberOfLines={1}>
      {value}
    </Text>
    {!!sub && <Text style={styles.kpiSub}>{sub}</Text>}
  </View>
);

const FeatureTile = ({ feature, badge }: { feature: Feature; badge?: string }) => (
  <Pressable style={styles.feature} onPress={() => router.push(feature.href as never)}>
    <View style={styles.featureIconWrap}>
      <feature.Icon size={20} color={GOLD} />
    </View>
    <View style={styles.featureBody}>
      <View style={styles.featureTitleRow}>
        <Text style={styles.featureTitle}>{feature.title}</Text>
        {!!badge && (
          <View style={styles.featureBadge}>
            <Text style={styles.featureBadgeText}>{badge}</Text>
          </View>
        )}
      </View>
      <Text style={styles.featureSub} numberOfLines={1}>
        {feature.sub}
      </Text>
    </View>
    <IconChevronRight size={18} color={GRAY} />
  </Pressable>
);

// A phone never hovers, so the play affordance is shown statically rather than
// on hover (the web file reveals it on hover).
const EpisodeMini = ({ ep, isMember, onPlay }: { ep: Episode; isMember: boolean; onPlay: (ep: Episode) => void }) => {
  const thumb = episodeThumb(ep);
  const locked = !!ep.premium && !isMember;
  return (
    <Pressable style={styles.mini} onPress={() => onPlay(ep)}>
      <View style={styles.miniArt}>
        {!!thumb && <Image source={{ uri: thumb }} style={styles.miniArtImg} resizeMode="cover" />}
        {locked && (
          <View style={styles.miniLock}>
            <IconLock size={12} color={GOLD} />
          </View>
        )}
        <View style={styles.miniPlay}>
          <IconPlayerPlayFilled size={12} color={DARK} />
        </View>
      </View>
      <Text style={styles.miniTitle} numberOfLines={2}>
        {ep.title}
      </Text>
      <Text style={styles.miniMeta}>
        {episodeDate(ep.created_at)}
        {ep.duration ? ` · ${formatTime(ep.duration)}` : ""}
      </Text>
    </Pressable>
  );
};

/** Renders nothing unless there is an update to announce, so the screen matches
 *  the site the rest of the time. */
const UpdateBanner = () => {
  const { isUpdatePending } = useUpdates();
  const { minimumRecommendedVersion } = useConfig();

  if (isUpdatePending) {
    return (
      <Message status="info" title="Opdatering tilgængelig" iconProps={{ name: "Refresh" }} style={styles.banner}>
        {"En nyere version af PL Showet er tilgængelig. Genstart appen for at opdatere."}
      </Message>
    );
  }

  const version = Constants.expoConfig?.version ?? "0.0.0";
  const shouldDisplayUpdate = minimumRecommendedVersion && semver.gt(minimumRecommendedVersion, version);
  if (!shouldDisplayUpdate) return null;

  return (
    <Message
      status="info"
      style={styles.banner}
      buttonProps={{ onPress: openStoreUrl, children: `Hent i ${Platform.select({ ios: "App Store", default: "Play Store" })}` }}
    >
      Anbefalet opdatering tilgængelig
    </Message>
  );
};

// ── Screen ────────────────────────────────────────────────
export default function HomeScreen() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  const { data: rawItems = [], isLoading, isFetching, refetch, error } = useContent();
  const { data: profile } = useUserProfile();
  const isMember = useIsMember();
  const mediaPlayer = useMediaPlayer();

  /* Prefetch — warms the caches the Fixtures section reads on open. */
  const userProfileId = useUserProfileId();
  const { data: round } = useFixturesLatestRound();
  const { data: seasonId } = useFixturesActiveSeasonId();
  useProfile(userProfileId);
  useFixturesMatchdays({ roundNumber: round?.number, seasonId: round?.season_id, userId: userProfileId });

  const { data: stats } = useFixturesStats({ userId: profile?.id ?? null, seasonId });
  const { data: currentDraw } = useCurrentDraw();
  const { data: participantCount } = useParticipantCount();

  const [refreshing, setRefreshing] = useState(false);
  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    refetch().finally(() => setRefreshing(false));
  }, [refetch]);
  const throttledRefresh = useMemo(() => throttle(handleRefresh, REFRESH_INTERVAL), [handleRefresh]);

  const episodes = useMemo(() => recentEpisodes(rawItems), [rawItems]);
  // Conversion lever: non-members see the newest PREMIUM episodes as locked
  // teasers; members get the latest across the board.
  const podcastRow = useMemo(() => (isMember ? episodes : episodes.filter((e) => e.premium)).slice(0, 8), [episodes, isMember]);

  const handlePlay = (ep: Episode) => mediaPlayer.load(ep);

  if (isLoading) {
    return (
      <View style={[styles.page, styles.loadingPage]}>
        <BrandedLoader size={84} label="Henter dit overblik" />
      </View>
    );
  }

  /* No web counterpart — the site just renders an empty feed. On a phone the
     fetch can fail for connectivity reasons, so the retry is kept. */
  if (error) {
    return (
      <View style={[styles.page, styles.errorScreen]}>
        <ThemedText align="center" variant="body">
          Kunne ikke hente indhold
        </ThemedText>
        <Button onPress={handleRefresh} loading={isFetching}>
          Prøv igen
        </Button>
      </View>
    );
  }

  const latest = stats?.[0];
  const roundNo = round?.number ?? latest?.round_number;
  const totalPoints = latest?.total_points;
  const overallRank = latest?.overall_rank;
  const roundPoints = latest?.points;
  const roundRank = latest?.rank;
  const drawTime = currentDraw?.prize?.draw_time;

  const displayName = profile?.public_name || profile?.full_name || "ven";
  const firstName = displayName.trim().split(/\s+/)[0] || displayName;
  const today = new Date().toLocaleDateString("da-DK", { weekday: "long", day: "numeric", month: "long" }).toUpperCase();

  // Members see their live stats; non-members see value-props that sell the app
  // (never a row of empty dashes).
  const kpis = isMember
    ? [
        { label: "Samlede point", value: totalPoints != null ? String(totalPoints) : "—", sub: "Fixtures", accent: true },
        { label: "Placering", value: overallRank != null ? `#${overallRank}` : "—", sub: "Samlet" },
        { label: "Aktiv runde", value: roundNo != null ? String(roundNo) : "—", sub: roundPoints != null ? `${roundPoints} point` : "Fixtures" },
        { label: "Med i lodtrækning", value: participantCount != null ? String(participantCount) : "—", sub: "medlemmer" },
      ]
    : [
        { label: "Podcasts", value: episodes.length ? `${episodes.length}+` : "Mange", sub: "afsnit & serier", accent: true },
        { label: "Fixtures", value: "Gratis", sub: "gæt & vind" },
        { label: "Lodtrækning", value: nextDrawLabel(drawTime), sub: "hver uge" },
        { label: "I klubben", value: participantCount != null ? String(participantCount) : "—", sub: "medlemmer" },
      ];

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.pageContent}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing || isFetching} onRefresh={throttledRefresh} tintColor={GOLD} />}
    >
      <UpdateBanner />

      <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
        {/* ── Header ───────────────────────────────────── */}
        <View style={styles.header}>
          <Text style={styles.eyebrow}>{today}</Text>
          <Text style={styles.h1}>Hej {firstName}</Text>
        </View>

        {/* ── Membership (members) / Join CTA (guests) ─── */}
        {isMember ? (
          <Pressable
            style={styles.membershipCardWrap}
            onPress={() => router.push("/account")}
            accessibilityRole="button"
            accessibilityLabel="Se din profil"
          >
            {!!profile && <MembershipCard profile={profile} showQr={false} />}
          </Pressable>
        ) : (
          /* IAP disabled: was a Pressable to /member carrying a "Bliv medlem"
             button and "fra 49 kr/md". The card stays, so a guest still sees what
             membership covers, but it no longer sells: no price, no join CTA and
             no route to the purchase screen. */
          <View style={styles.joinCard}>
            <View style={styles.joinBody}>
              <Text style={styles.joinKicker}>MEDLEMSKAB</Text>
              <Text style={styles.joinTitle}>Få adgang til det hele</Text>
              <Text style={styles.joinSub}>Alle afsnit, rabatter, rejser & ugentlige lodtrækninger.</Text>
            </View>
          </View>
        )}

        {/* ── KPI row ──────────────────────────────────── */}
        <View style={styles.kpiRow}>
          {kpis.map((k) => (
            <KpiTile key={k.label} label={k.label} value={k.value} sub={k.sub} accent={k.accent} />
          ))}
        </View>

        {/* ── Command-center modules ───────────────────── */}
        <View style={styles.modules}>
          <Pressable style={[styles.module, styles.moduleFeatured]} onPress={() => router.push("/fixtures" as never)}>
            <View style={styles.moduleHead}>
              <Text style={styles.moduleKicker}>DENNE UGE · FIXTURES</Text>
              <IconArrowRight size={16} color={GOLD} />
            </View>
            <Text style={styles.moduleTitle}>{roundNo != null ? `Runde ${roundNo} er i gang` : "Fixtures-spillet"}</Text>
            <Text style={styles.moduleSub}>
              {roundRank != null && roundPoints != null
                ? `Du har ${roundPoints} point i runden — placering #${roundRank}.`
                : "Gæt resultaterne i denne runde og saml point."}
            </Text>
            <View style={styles.modulePills}>
              <View style={styles.modulePill}>
                <Text style={styles.modulePillValue}>{roundPoints ?? "—"}</Text>
                <Text style={styles.modulePillLabel}>Rundepoint</Text>
              </View>
              <View style={styles.modulePill}>
                <Text style={styles.modulePillValue}>{roundRank != null ? `#${roundRank}` : "—"}</Text>
                <Text style={styles.modulePillLabel}>Rundeplacering</Text>
              </View>
            </View>
            <View style={styles.moduleCta}>
              <Text style={styles.moduleCtaText}>Spil runden</Text>
            </View>
          </Pressable>

          <Pressable style={styles.module} onPress={() => router.push("/lykkehjul" as never)}>
            <View style={styles.moduleHead}>
              <Text style={styles.moduleKicker}>UGENTLIG · LODTRÆKNING</Text>
              <IconArrowRight size={16} color={GOLD} />
            </View>
            <Text style={styles.moduleTitle} numberOfLines={2}>
              {currentDraw?.prize?.title ?? "Ugentlig lodtrækning"}
            </Text>
            {/* IAP disabled: the guest line read "Bliv medlem og kom med." It now
                states the fact without prompting a purchase. */}
            <Text style={styles.moduleSub}>
              {isMember
                ? `Du er automatisk med. Trækkes ${nextDrawLabel(drawTime)}.`
                : `Kun for medlemmer. Trækkes ${nextDrawLabel(drawTime)}.`}
            </Text>
            <View style={styles.modulePills}>
              <View style={styles.modulePill}>
                <Text style={styles.modulePillValue}>{nextDrawLabel(drawTime)}</Text>
                <Text style={styles.modulePillLabel}>Næste trækning</Text>
              </View>
              <View style={styles.modulePill}>
                <Text style={styles.modulePillValue}>{participantCount ?? "—"}</Text>
                <Text style={styles.modulePillLabel}>Deltagere</Text>
              </View>
            </View>
            <View style={styles.moduleCta}>
              <Text style={styles.moduleCtaText}>Se lodtrækning</Text>
            </View>
          </Pressable>
        </View>

        {/* ── All features ─────────────────────────────── */}
        <View style={styles.section}>
          <SectionHeader kicker="UDFORSK" title="Alle funktioner" />
          <View style={styles.featureGrid}>
            {FEATURES.map((f) => (
              <FeatureTile
                key={f.key}
                feature={f}
                badge={
                  f.key === "stillingen" && overallRank != null
                    ? `#${overallRank}`
                    : f.key === "fixtures" && roundNo != null
                      ? `Runde ${roundNo}`
                      : f.key === "lykkehjul"
                        ? nextDrawLabel(drawTime)
                        : undefined
                }
              />
            ))}
          </View>
        </View>

        {/* ── Podcasts (secondary) ─────────────────────── */}
        {podcastRow.length > 0 && (
          <View style={styles.section}>
            <SectionHeader
              kicker={isMember ? "PODCAST" : "MEDLEMSINDHOLD"}
              title={isMember ? "Seneste afsnit" : "Seneste medlemsindhold"}
              href={isMember ? "/podcasts" : "/member"}
            />
            {!isMember && <Text style={styles.podcastHint}>Afspil de fulde afsnit med et medlemskab.</Text>}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carousel} style={styles.carouselScroll}>
              {podcastRow.map((ep) => (
                <EpisodeMini key={`mini-${ep.id}`} ep={ep} isMember={isMember} onPlay={handlePlay} />
              ))}
            </ScrollView>
          </View>
        )}

        {/* IAP disabled: the guest upgrade strip is commented out whole. It was a
            pure sales unit - "fra 49 kr/md" and a "Bliv medlem" button - and this
            app ships no pricing or join CTA on any screen. The podcast row above
            already marks member-only episodes as locked. */}
        {/* {!isMember && (
          <View style={styles.upgradeStrip}>
            <View style={styles.upgradeBody}>
              <Text style={styles.upgradeTitle}>Få adgang til det hele</Text>
              <Text style={styles.upgradeSub}>Afsnit, rabatter, rejser & ugentlige lodtrækninger — fra 49 kr/md.</Text>
            </View>
            <Pressable style={styles.upgradeCta} onPress={() => router.push("/member" as never)}>
              <Text style={styles.upgradeCtaText}>Bliv medlem</Text>
            </Pressable>
          </View>
        )} */}
      </View>
    </ScrollView>
  );
}

// ── Styles ────────────────────────────────────────────────
const DARK = "#0E0A16";
const PANEL = "#171320";
const PANEL_HI = "#1E1829";
const GOLD = "#E8C65A";
const GRAY = "#9A93A6";
const CLOUD = "#F5F3F8";
const BORDER = "rgba(255,255,255,0.07)";

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: DARK },
  loadingPage: { alignItems: "center", justifyContent: "center", minHeight: 400 },
  pageContent: { flexGrow: 1, paddingBottom: 96 },
  inner: { paddingHorizontal: 20, paddingTop: 24, gap: 32 },
  innerDesktop: { paddingHorizontal: 40, paddingTop: 32, maxWidth: 1200, width: "100%", alignSelf: "center" },
  banner: { marginTop: 16, marginHorizontal: 20 },
  errorScreen: { justifyContent: "center", alignItems: "center", gap: 16, paddingHorizontal: 24 },

  // Header
  header: { gap: 4 },
  eyebrow: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 1.4, color: GOLD },
  h1: { fontFamily: "Anton", fontSize: 30, color: CLOUD },

  // Section header
  section: { gap: 16 },
  sectionHeaderRow: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 12 },
  sectionKicker: { fontFamily: "InterSemiBold", fontSize: 10, letterSpacing: 1.4, color: GOLD, marginBottom: 4 },
  sectionTitle: { fontFamily: "Anton", fontSize: 20, letterSpacing: 0.4, color: CLOUD },
  seeAll: { flexDirection: "row", alignItems: "center", gap: 6 },
  seeAllText: { fontFamily: "InterSemiBold", fontSize: 12, color: GOLD },

  // Membership card (members)
  membershipCardWrap: { width: "100%", alignItems: "center" },

  // Join CTA (guests)
  joinCard: {
    flexDirection: "column",
    gap: 16,
    backgroundColor: "rgba(232,198,90,0.07)",
    borderWidth: 1,
    borderColor: "rgba(232,198,90,0.32)",
    borderRadius: 16,
    padding: 20,
  },
  joinBody: { flexShrink: 1, gap: 4 },
  joinKicker: { fontFamily: "InterSemiBold", fontSize: 10, letterSpacing: 1.4, color: GOLD },
  joinTitle: { fontFamily: "Anton", fontSize: 22, color: CLOUD },
  joinSub: { fontFamily: "Inter", fontSize: 13, lineHeight: 20, color: GRAY },
  joinCtaWrap: { alignItems: "flex-start", gap: 6 },
  joinCta: { backgroundColor: GOLD, borderRadius: 999, paddingHorizontal: 24, paddingVertical: 13 },
  joinCtaText: { fontFamily: "Anton", fontSize: 14, letterSpacing: 0.4, color: DARK },
  joinPrice: { fontFamily: "Inter", fontSize: 11, color: GRAY },

  // KPI row (two columns at phone width)
  kpiRow: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  kpi: {
    flexGrow: 1,
    flexBasis: "45%",
    minWidth: 140,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 14,
    padding: 16,
  },
  kpiLabel: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 0.6, color: GRAY, marginBottom: 8 },
  kpiValue: { fontFamily: "Anton", fontSize: 26, color: CLOUD },
  kpiValueAccent: { color: GOLD },
  kpiSub: { fontFamily: "Inter", fontSize: 11, color: GRAY, marginTop: 2 },

  // Modules
  modules: { flexDirection: "column", gap: 16 },
  module: { backgroundColor: PANEL, borderWidth: 1, borderColor: BORDER, borderRadius: 16, padding: 20, gap: 12 },
  moduleFeatured: { borderColor: "rgba(232,198,90,0.4)", backgroundColor: "#1B1426" },
  moduleHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  moduleKicker: { fontFamily: "InterSemiBold", fontSize: 10, letterSpacing: 1.2, color: GOLD },
  moduleTitle: { fontFamily: "Anton", fontSize: 19, color: CLOUD },
  moduleSub: { fontFamily: "Inter", fontSize: 13, lineHeight: 20, color: GRAY },
  modulePills: { flexDirection: "row", gap: 10 },
  modulePill: { flex: 1, backgroundColor: PANEL_HI, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 12 },
  modulePillValue: { fontFamily: "Anton", fontSize: 17, color: GOLD },
  modulePillLabel: { fontFamily: "Inter", fontSize: 10, letterSpacing: 0.4, color: GRAY, marginTop: 2 },
  moduleCta: {
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: "rgba(232,198,90,0.4)",
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 9,
    marginTop: 2,
  },
  moduleCtaText: { fontFamily: "InterSemiBold", fontSize: 12, color: GOLD, letterSpacing: 0.4 },

  // Feature grid (single column on phone)
  featureGrid: { flexDirection: "column", gap: 12 },
  feature: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 14,
    padding: 16,
  },
  featureIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 11,
    backgroundColor: "rgba(232,198,90,0.1)",
    borderWidth: 1,
    borderColor: "rgba(232,198,90,0.22)",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  featureBody: { flex: 1 },
  featureTitleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  featureTitle: { fontFamily: "InterSemiBold", fontSize: 15, color: CLOUD },
  featureBadge: { backgroundColor: "rgba(232,198,90,0.14)", borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 },
  featureBadgeText: { fontFamily: "InterSemiBold", fontSize: 10, color: GOLD, letterSpacing: 0.3 },
  featureSub: { fontFamily: "Inter", fontSize: 12, color: GRAY, marginTop: 2 },

  // Podcast carousel
  carouselScroll: { marginHorizontal: -4 },
  carousel: { gap: 14, paddingHorizontal: 4, paddingVertical: 2 },
  podcastHint: { fontFamily: "Inter", fontSize: 12.5, color: GRAY, marginTop: -6 },
  mini: { width: 168 },
  miniArt: {
    width: "100%",
    height: 104,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: PANEL_HI,
    borderWidth: 1,
    borderColor: BORDER,
    position: "relative",
    marginBottom: 10,
  },
  miniArtImg: { width: "100%", height: "100%" },
  miniLock: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "rgba(14,10,22,0.85)",
    borderWidth: 1,
    borderColor: "rgba(232,198,90,0.4)",
    alignItems: "center",
    justifyContent: "center",
  },
  miniPlay: {
    position: "absolute",
    bottom: 8,
    left: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: GOLD,
    alignItems: "center",
    justifyContent: "center",
  },
  miniTitle: { fontFamily: "InterSemiBold", fontSize: 13.5, lineHeight: 18, color: CLOUD },
  miniMeta: { fontFamily: "Inter", fontSize: 11, color: GRAY, marginTop: 4 },

  // Upgrade strip (guests)
  upgradeStrip: {
    flexDirection: "column",
    gap: 14,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: "rgba(232,198,90,0.28)",
    borderRadius: 16,
    padding: 20,
  },
  upgradeBody: { flexShrink: 1 },
  upgradeTitle: { fontFamily: "Anton", fontSize: 18, color: CLOUD, marginBottom: 4 },
  upgradeSub: { fontFamily: "Inter", fontSize: 13, lineHeight: 20, color: GRAY },
  upgradeCta: { alignSelf: "flex-start", backgroundColor: GOLD, borderRadius: 999, paddingHorizontal: 22, paddingVertical: 12 },
  upgradeCtaText: { fontFamily: "Anton", fontSize: 13, letterSpacing: 0.4, color: DARK },
});
