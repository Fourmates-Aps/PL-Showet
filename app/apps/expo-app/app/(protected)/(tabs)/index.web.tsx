import { useContent } from "@/api/content";
import { useUserProfile } from "@/api/profile";
import { useCurrentDraw, useParticipantCount } from "@/api/draws";
import { useFixturesActiveSeasonId, useFixturesLatestRound, useFixturesStats } from "@/api/fixtures";
import { useIsMember } from "@/utils/useUserProfile";
import { BrandedLoader } from "@/components/BrandedLoader";
import { Collection, Episode, TimelineContent } from "@/types/Content";
import { formatTime } from "@/utils/formatTime";
import {
  IconArrowRight,
  IconBallFootball,
  IconBrain,
  IconChartBar,
  IconChevronRight,
  IconCrown,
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
import { router } from "expo-router";
import { useMemo, useState } from "react";
// eslint-disable-next-line no-restricted-imports -- web-only command center uses RN Text directly (matches sibling web screens).
import { Image, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { episodeImage } from "@/utils/muxImage";

// ── helpers ───────────────────────────────────────────────
const isEpisode = (item: TimelineContent): item is Episode => "playback_id" in item && !("episodes" in item);
const isCollection = (item: TimelineContent): item is Collection => "episodes" in item;

const episodeThumb = (ep?: Episode): string => (ep ? (episodeImage(ep, { time: 0, ext: "png" }) ?? "") : "");

const recentEpisodes = (items: TimelineContent[]): Episode[] => {
  const flat: Episode[] = [];
  const seen = new Set<number>();
  for (const item of items) {
    if (isCollection(item)) for (const ep of item.episodes) if (!seen.has(ep.id)) (seen.add(ep.id), flat.push(ep));
    else if (isEpisode(item) && !seen.has(item.id)) (seen.add(item.id), flat.push(item));
  }
  return flat.sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
};

const episodeDate = (iso?: string): string =>
  iso ? new Date(iso).toLocaleDateString("da-DK", { day: "numeric", month: "short" }) : "";

const nextDrawLabel = (drawTime?: string): string => {
  if (!drawTime) return "Snart";
  return new Date(drawTime).toLocaleDateString("da-DK", { weekday: "short", day: "numeric", month: "short" });
};

// ── feature catalogue ─────────────────────────────────────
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

// ── reusable blocks ───────────────────────────────────────
const SectionHeader = ({ kicker, title, href }: { kicker: string; title: string; href?: string }) => (
  <View style={styles.sectionHeaderRow}>
    <View>
      <Text style={styles.sectionKicker}>{kicker}</Text>
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
    {!!href && (
      <Pressable style={styles.seeAll} onPress={() => router.push(href as any)}>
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

const openEpisode = (ep: Episode) => router.push(`/episode/${ep.id}` as any);

const EpisodeMini =({ ep, isMember }: { ep: Episode; isMember: boolean }) => {
  const [hover, setHover] = useState(false);
  const thumb = episodeThumb(ep);
  const locked = !!ep.premium && !isMember;
  return (
    <Pressable
      style={styles.mini}
      onPress={() => openEpisode(ep)}
      onHoverIn={() => setHover(true)}
      onHoverOut={() => setHover(false)}
    >
      <View style={[styles.miniArt, hover && styles.miniArtHover]}>
        {!!thumb && <Image source={{ uri: thumb }} style={styles.miniArtImg} resizeMode="cover" />}
        {locked && (
          <View style={styles.miniLock}>
            <IconLock size={12} color={GOLD} />
          </View>
        )}
        <View style={[styles.miniPlay, hover && styles.miniPlayHover]}>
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

const FeatureTile = ({ feature, badge }: { feature: Feature; badge?: string }) => (
  <Pressable style={styles.feature} onPress={() => router.push(feature.href as any)}>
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

// ── screen ────────────────────────────────────────────────
export default function HomeCommandCenter() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  const { data: profile } = useUserProfile();
  const isMember = useIsMember();
  const { data: rawItems = [], isLoading } = useContent();
  const { data: seasonId } = useFixturesActiveSeasonId();
  const { data: round } = useFixturesLatestRound();
  const { data: stats } = useFixturesStats({ userId: profile?.id ?? null, seasonId });
  const { data: currentDraw } = useCurrentDraw();
  const { data: participantCount } = useParticipantCount();

  const latest = stats?.[0];
  const episodes = useMemo(() => recentEpisodes(rawItems), [rawItems]);
  // Conversion lever: non-members see the newest PREMIUM episodes as locked
  // teasers (what they're missing); members get the latest across the board.
  const podcastRow = useMemo(
    () => (isMember ? episodes : episodes.filter((e) => e.premium)).slice(0, 8),
    [episodes, isMember],
  );

  if (isLoading) {
    return (
      <View style={[styles.page, styles.loadingPage]}>
        <BrandedLoader size={84} label="Henter dit overblik" />
      </View>
    );
  }

  const displayName = profile?.public_name || profile?.full_name || "ven";
  const firstName = displayName.trim().split(/\s+/)[0] || displayName;
  const today = new Date().toLocaleDateString("da-DK", { weekday: "long", day: "numeric", month: "long" }).toUpperCase();

  const roundNo = round?.number ?? latest?.round_number;
  const totalPoints = latest?.total_points;
  const overallRank = latest?.overall_rank;
  const roundPoints = latest?.points;
  const roundRank = latest?.rank;
  const drawTime = currentDraw?.prize?.draw_time;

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
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
      <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
        {/* ── Header ──────────────────────────────────── */}
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.eyebrow}>{today}</Text>
            <Text style={styles.h1}>Hej {firstName}</Text>
          </View>
        </View>

        {/* ── Join CTA (non-members, high up) ─────────── */}
        {!isMember && (
          <Pressable style={styles.joinCard} onPress={() => router.push("/member" as any)}>
            <View style={styles.joinBody}>
              <Text style={styles.joinKicker}>MEDLEMSKAB</Text>
              <Text style={styles.joinTitle}>Få adgang til det hele</Text>
              <Text style={styles.joinSub}>Alle afsnit, rabatter, rejser & ugentlige lodtrækninger.</Text>
            </View>
            <View style={styles.joinCtaWrap}>
              <View style={styles.joinCta}>
                <Text style={styles.joinCtaText}>Bliv medlem</Text>
              </View>
              <Text style={styles.joinPrice}>fra 49 kr/md</Text>
            </View>
          </Pressable>
        )}

        {/* ── KPI row ─────────────────────────────────── */}
        <View style={[styles.kpiRow, isDesktop && styles.kpiRowDesktop]}>
          {kpis.map((k) => (
            <KpiTile key={k.label} label={k.label} value={k.value} sub={k.sub} accent={k.accent} />
          ))}
        </View>

        {/* ── Command-center modules (primary) ────────── */}
        <View style={[styles.modules, isDesktop && styles.modulesDesktop]}>
          <Pressable style={[styles.module, styles.moduleFeatured]} onPress={() => router.push("/fixtures" as any)}>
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

          <Pressable style={styles.module} onPress={() => router.push("/lykkehjul" as any)}>
            <View style={styles.moduleHead}>
              <Text style={styles.moduleKicker}>UGENTLIG · LODTRÆKNING</Text>
              <IconArrowRight size={16} color={GOLD} />
            </View>
            <Text style={styles.moduleTitle} numberOfLines={2}>
              {currentDraw?.prize?.title ?? "Ugentlig lodtrækning"}
            </Text>
            <Text style={styles.moduleSub}>
              {isMember
                ? `Du er automatisk med. Trækkes ${nextDrawLabel(drawTime)}.`
                : `Bliv medlem og kom med. Trækkes ${nextDrawLabel(drawTime)}.`}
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

        {/* ── All features ────────────────────────────── */}
        <View style={styles.section}>
          <SectionHeader kicker="UDFORSK" title="Alle funktioner" />
          <View style={[styles.featureGrid, isDesktop && styles.featureGridDesktop]}>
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

        {/* ── Podcasts (secondary) ────────────────────── */}
        {podcastRow.length > 0 && (
          <View style={styles.section}>
            <SectionHeader
              kicker={isMember ? "PODCAST" : "MEDLEMSINDHOLD"}
              title={isMember ? "Seneste afsnit" : "Seneste medlemsindhold"}
              href={isMember ? "/podcasts" : "/member"}
            />
            {!isMember && <Text style={styles.podcastHint}>Afspil de fulde afsnit med et medlemskab.</Text>}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.carousel}
              style={styles.carouselScroll}
            >
              {podcastRow.map((ep) => (
                <EpisodeMini key={`mini-${ep.id}`} ep={ep} isMember={isMember} />
              ))}
            </ScrollView>
          </View>
        )}

        {/* ── Membership ──────────────────────────────── */}
        {isMember ? (
          <Pressable style={styles.memberStrip} onPress={() => router.push("/medlemskort" as any)}>
            <View style={styles.memberStripIcon}>
              <IconId size={20} color={GOLD} />
            </View>
            <View style={styles.memberStripBody}>
              <Text style={styles.memberStripTitle}>Dit medlemskab er aktivt</Text>
              <Text style={styles.memberStripSub}>Åbn dit digitale medlemskort</Text>
            </View>
            <IconChevronRight size={18} color={GRAY} />
          </Pressable>
        ) : (
          <View style={styles.upgradeStrip}>
            <View style={styles.upgradeBody}>
              <Text style={styles.upgradeTitle}>Få adgang til det hele</Text>
              <Text style={styles.upgradeSub}>Afsnit, rabatter, rejser & ugentlige lodtrækninger — fra 49 kr/md.</Text>
            </View>
            <Pressable style={styles.upgradeCta} onPress={() => router.push("/member" as any)}>
              <Text style={styles.upgradeCtaText}>Bliv medlem</Text>
            </Pressable>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

// ── styles ────────────────────────────────────────────────
const DARK = "#0E0A16";
const PANEL = "#171320";
const PANEL_HI = "#1E1829";
const GOLD = "#E8C65A";
const GRAY = "#9A93A6";
const CLOUD = "#F5F3F8";
const BORDER = "rgba(255,255,255,0.07)";

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: DARK,
    _web: {
      backgroundImage: "radial-gradient(90% 40% at 50% -10%, rgba(86,2,111,0.28) 0%, rgba(14,10,22,0) 55%)" as any,
      backgroundAttachment: "fixed" as any,
    },
  },
  loadingPage: { alignItems: "center", justifyContent: "center", minHeight: 400, _web: { minHeight: "70vh" as any } },
  pageContent: { flexGrow: 1, paddingBottom: 96 },
  inner: { paddingHorizontal: 20, paddingTop: 24, gap: 32 },
  innerDesktop: {
    _web: { maxWidth: 1200, marginHorizontal: "auto" as any, width: "100%", paddingHorizontal: 40, paddingTop: 32 },
  },

  // Header
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  headerText: { flexShrink: 1 },
  eyebrow: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 1.4, color: GOLD, marginBottom: 4 },
  h1: { fontFamily: "Anton", fontSize: 30, color: CLOUD },
  statusChip: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999 },
  statusChipMember: { backgroundColor: GOLD },
  statusChipGuest: { borderWidth: 1, borderColor: BORDER, backgroundColor: PANEL },
  statusChipText: { fontFamily: "InterSemiBold", fontSize: 10, letterSpacing: 1 },
  statusChipTextMember: { color: DARK },
  statusChipTextGuest: { color: GRAY },

  // Section header
  section: { gap: 16 },
  sectionHeaderRow: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 12 },
  sectionKicker: { fontFamily: "InterSemiBold", fontSize: 10, letterSpacing: 1.4, color: GOLD, marginBottom: 4 },
  sectionTitle: { fontFamily: "Anton", fontSize: 20, letterSpacing: 0.4, color: CLOUD },
  seeAll: { flexDirection: "row", alignItems: "center", gap: 6, _web: { cursor: "pointer" as any } },
  seeAllText: { fontFamily: "InterSemiBold", fontSize: 12, color: GOLD },

  // KPI
  kpiRow: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  kpiRowDesktop: { _web: { display: "grid" as any, gridTemplateColumns: "repeat(4, 1fr)" as any, gap: 12 } },
  kpi: { flexGrow: 1, flexBasis: "45%", minWidth: 140, _web: { minWidth: 0 as any }, backgroundColor: PANEL, borderWidth: 1, borderColor: BORDER, borderRadius: 14, padding: 16 },
  kpiLabel: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 0.6, color: GRAY, marginBottom: 8 },
  kpiValue: { fontFamily: "Anton", fontSize: 26, color: CLOUD },
  kpiValueAccent: { color: GOLD },
  kpiSub: { fontFamily: "Inter", fontSize: 11, color: GRAY, marginTop: 2 },

  // Join CTA (non-members)
  joinCard: {
    flexDirection: "column",
    gap: 16,
    backgroundColor: "rgba(232,198,90,0.07)",
    borderWidth: 1,
    borderColor: "rgba(232,198,90,0.32)",
    borderRadius: 16,
    padding: 20,
    _web: { cursor: "pointer" as any, flexDirection: "row" as any, alignItems: "center" as any, justifyContent: "space-between" as any },
  },
  joinBody: { flexShrink: 1, gap: 4 },
  joinKicker: { fontFamily: "InterSemiBold", fontSize: 10, letterSpacing: 1.4, color: GOLD },
  joinTitle: { fontFamily: "Anton", fontSize: 22, color: CLOUD },
  joinSub: { fontFamily: "Inter", fontSize: 13, lineHeight: 20, color: GRAY },
  joinCtaWrap: { alignItems: "flex-start", gap: 6, _web: { alignItems: "flex-end" as any } },
  joinCta: { backgroundColor: GOLD, borderRadius: 999, paddingHorizontal: 24, paddingVertical: 13, _web: { cursor: "pointer" as any } },
  joinCtaText: { fontFamily: "Anton", fontSize: 14, letterSpacing: 0.4, color: DARK },
  joinPrice: { fontFamily: "Inter", fontSize: 11, color: GRAY },

  // Featured episode
  featured: {
    flexDirection: "column",
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 18,
    overflow: "hidden",
    _web: { cursor: "pointer" as any, transition: "border-color 0.2s ease, transform 0.2s ease" as any, flexDirection: "row" as any },
  },
  featuredHover: { borderColor: "rgba(232,198,90,0.45)" },
  featuredArt: {
    position: "relative",
    width: "100%",
    height: 180,
    backgroundColor: PANEL_HI,
    _web: { width: "42%" as any, maxWidth: 420, height: "auto" as any, aspectRatio: "16/10" as any },
  },
  featuredArtImg: { width: "100%", height: "100%" },
  featuredPlay: {
    position: "absolute",
    left: 16,
    bottom: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: GOLD,
    alignItems: "center",
    justifyContent: "center",
    _web: { boxShadow: "0 8px 20px rgba(0,0,0,0.4)" as any },
  },
  premiumTag: {
    position: "absolute",
    top: 12,
    left: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: GOLD,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  premiumTagText: { fontFamily: "Anton", fontSize: 9, letterSpacing: 0.6, color: DARK },
  featuredBody: { flex: 1, padding: 22, gap: 8, justifyContent: "center" },
  featuredKicker: { fontFamily: "InterSemiBold", fontSize: 10, letterSpacing: 1.2, color: GOLD },
  featuredTitle: { fontFamily: "Anton", fontSize: 22, lineHeight: 28, color: CLOUD },
  featuredDesc: { fontFamily: "Inter", fontSize: 13.5, lineHeight: 21, color: GRAY },
  featuredFooter: { flexDirection: "row", alignItems: "center", gap: 16, marginTop: 6 },
  featuredCta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: GOLD,
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  featuredCtaText: { fontFamily: "Anton", fontSize: 13, letterSpacing: 0.4, color: DARK },
  featuredDuration: { fontFamily: "InterSemiBold", fontSize: 12, color: GRAY },

  // Episode carousel
  carouselScroll: { marginHorizontal: -4 },
  carousel: { gap: 14, paddingHorizontal: 4, paddingVertical: 2 },
  podcastHint: { fontFamily: "Inter", fontSize: 12.5, color: GRAY, marginTop: -6 },
  mini: { width: 168, _web: { cursor: "pointer" as any } },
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
    _web: { transition: "border-color 0.15s ease" as any },
  },
  miniArtHover: { borderColor: "rgba(232,198,90,0.45)" },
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
    opacity: 0,
    _web: { transition: "opacity 0.15s ease" as any },
  },
  miniPlayHover: { opacity: 1 },
  miniTitle: { fontFamily: "InterSemiBold", fontSize: 13.5, lineHeight: 18, color: CLOUD },
  miniMeta: { fontFamily: "Inter", fontSize: 11, color: GRAY, marginTop: 4 },

  // Modules
  modules: { flexDirection: "column", gap: 16 },
  modulesDesktop: { _web: { display: "grid" as any, gridTemplateColumns: "1fr 1fr" as any, gap: 16 } },
  module: {
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 16,
    padding: 20,
    gap: 12,
    _web: { cursor: "pointer" as any, transition: "border-color 0.15s ease" as any },
  },
  moduleFeatured: {
    borderColor: "rgba(232,198,90,0.4)",
    backgroundColor: "#1B1426",
    _web: { boxShadow: "0 0 0 1px rgba(232,198,90,0.12), 0 12px 34px -14px rgba(0,0,0,0.7)" as any },
  },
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

  // Feature grid
  featureGrid: { flexDirection: "column", gap: 12 },
  featureGridDesktop: { _web: { display: "grid" as any, gridTemplateColumns: "repeat(3, 1fr)" as any, gap: 12 } },
  feature: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 14,
    padding: 16,
    _web: { cursor: "pointer" as any, transition: "border-color 0.15s ease, background-color 0.15s ease" as any },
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

  // Membership
  memberStrip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 14,
    padding: 16,
    _web: { cursor: "pointer" as any },
  },
  memberStripIcon: {
    width: 44,
    height: 44,
    borderRadius: 11,
    backgroundColor: "rgba(232,198,90,0.1)",
    borderWidth: 1,
    borderColor: "rgba(232,198,90,0.22)",
    alignItems: "center",
    justifyContent: "center",
  },
  memberStripBody: { flex: 1 },
  memberStripTitle: { fontFamily: "InterSemiBold", fontSize: 15, color: CLOUD },
  memberStripSub: { fontFamily: "Inter", fontSize: 12, color: GRAY, marginTop: 2 },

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
  upgradeCta: { alignSelf: "flex-start", backgroundColor: GOLD, borderRadius: 999, paddingHorizontal: 22, paddingVertical: 12, _web: { cursor: "pointer" as any } },
  upgradeCtaText: { fontFamily: "Anton", fontSize: 13, letterSpacing: 0.4, color: DARK },
});
