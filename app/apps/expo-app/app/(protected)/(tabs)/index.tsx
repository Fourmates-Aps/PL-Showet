import { useCallback, useMemo, useState } from "react";
// eslint-disable-next-line no-restricted-imports -- mirrors the web home screen, which styles RN primitives directly.
import { Image, Platform, Pressable, RefreshControl, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Href, router } from "expo-router";
import {
  IconArrowRight,
  IconChevronRight,
  IconCrown,
  IconGift,
  IconLock,
  IconPlane,
  IconPlayerPlayFilled,
  IconTag,
} from "@tabler/icons-react-native";
import throttle from "lodash.throttle";
import Constants from "expo-constants";
import { useUpdates } from "expo-updates";
import semver from "semver";
import { useContent } from "@/api/content";
import { useFixturesLatestRound, useFixturesMatchdays } from "@/api/fixtures";
import { useProfile, useUserProfile, useUserProfileId } from "@/api/profile";
import { useIsMember } from "@/utils/useUserProfile";
import { useConfig } from "@/utils/useConfig";
import { openStoreUrl } from "@/utils/openStoreUrl";
import { useMediaPlayer } from "@/components/mediaPlayer/useMediaPlayer";
import { Button } from "@/components/Button";
import { Message } from "@/components/Message";
import { MembershipCard } from "@/components/member/MembershipCard";
import { NotificationsPermissionBanner } from "@/components/notifications/NotificationsPermissionBanner";
import { Text as ThemedText } from "@/components/text/Text";
import { Collection, Episode, TimelineContent } from "@/types/Content";
import { formatTime } from "@/utils/formatTime";
import { webAsset } from "@/utils/webAsset";
import { antonLineBox } from "@/utils/antonLineBox";
import { episodeImage } from "@/utils/muxImage";

/**
 * The signed-in home screen, matching plshowet.dk's mobile home: a greeting, the
 * digital membership card (or a locked stand-in), the shortcut cards, then the
 * latest episodes.
 *
 * Pull-to-refresh is kept from the previous native home. The website has no
 * equivalent, but removing a gesture people already use would be a loss rather
 * than a match.
 *
 * Three things carry over from the old native home because they have no web
 * counterpart at all, and dropping them would be a regression rather than a
 * match: the update banner (OTA restart notice + the store prompt driven by
 * `config.minimumRecommendedVersion`), the fetch-failure retry state, and the
 * Fixtures cache prefetch. All three are invisible in the happy path, so the
 * screen still renders exactly like the site.
 */

const REFRESH_INTERVAL = __DEV__ ? 1000 : 10000; /* 10 seconds, 1 for dev */

// ── Type helpers ──────────────────────────────────────────
const isEpisode = (item: TimelineContent): item is Episode => "playback_id" in item && !("episodes" in item);
const isCollection = (item: TimelineContent): item is Collection => "episodes" in item;

const getThumbnail = (item: Episode): string => episodeImage(item, { time: 0, ext: "png" }) ?? "";

const getDate = (item: Episode): string | null => {
  if (!item.created_at) return null;
  return new Date(item.created_at).toLocaleDateString("da-DK", { day: "numeric", month: "short", year: "numeric" });
};

// ── Shortcut tiles (shared by member/non-member) ─────
// Members get three tiles so the column fills the height of the membership card
// beside it; guests get the two paywall teasers.
type Shortcut = { key: string; Icon: typeof IconTag; title: string; sub: string; href: Href };

const MEMBER_SHORTCUTS: Shortcut[] = [
  { key: "rabat", Icon: IconTag, title: "Rabatkoder", sub: "Se dine eksklusive medlemsrabatter", href: "/rabatkoder" },
  {
    key: "lykke",
    Icon: IconGift,
    title: "Ugentlig lodtrækninger",
    sub: "Vær automatisk med i den ugentlige lodtrækning om fede præmier",
    href: "/lykkehjul",
  },
  { key: "rejser", Icon: IconPlane, title: "Rejser", sub: "Book rejser til eksklusiv medlemspris", href: "/rejser" },
];

const GUEST_SHORTCUTS: Shortcut[] = [
  /* IAP disabled: was `href: "/member"`. Points at the real screen instead, which
     shows its own locked card — the same thing the Lykkehjul tile below does. */
  /* IAP disabled: both subtitles were prompts to buy. They now describe what the
     section is, and the padlock icon already says it is locked.
     Was: "Bliv medlem for at få adgang til eksklusive rabatter" and
          "Bliv medlem og kom med i de ugentlige lodtrækninger om fede præmier". */
  { key: "rabat", Icon: IconLock, title: "Rabatkoder", sub: "Eksklusive rabatter hos vores samarbejdspartnere", href: "/rabatkoder" },
  {
    key: "lykke",
    Icon: IconLock,
    title: "Ugentlig lodtrækninger",
    sub: "Ugentlige lodtrækninger om fede præmier",
    href: "/lykkehjul",
  },
];

const ActionCards = ({ isMember }: { isMember: boolean }) => (
  <>
    {(isMember ? MEMBER_SHORTCUTS : GUEST_SHORTCUTS).map(({ key, Icon, title, sub, href }) => (
      <Pressable key={key} style={styles.actionCard} onPress={() => router.push(href)}>
        <View style={styles.actionIconWrap}>
          <Icon size={20} color={GOLD} />
        </View>
        <View style={styles.actionTextWrap}>
          <Text style={styles.actionTitle}>{title}</Text>
          <Text style={styles.actionSub}>{sub}</Text>
        </View>
        <IconChevronRight size={18} color={GOLD} />
      </Pressable>
    ))}
  </>
);

// ── Episode card ─────────────────────────────────────────
const EpisodeCard = ({ item, onPlay, isMember }: { item: Episode; onPlay: (item: Episode) => void; isMember: boolean }) => {
  const thumb = getThumbnail(item);
  const dur = formatTime(item.duration);
  const premium = item.premium;
  const date = getDate(item);
  const locked = premium && !isMember;

  return (
    <Pressable style={styles.card} onPress={() => onPlay(item)}>
      <View style={styles.cardImageWrap}>
        {!!thumb && <Image source={{ uri: thumb }} style={styles.cardImage} resizeMode="cover" />}
        {premium && (
          <View style={styles.premiumBadge}>
            <IconCrown size={12} color={DARK} />
            <Text style={styles.premiumBadgeText}>MEDLEMSINDHOLD</Text>
          </View>
        )}
        {/* The padlock that used to sit in the top-right corner of a premium
            card is gone. It read as "you cannot open this" and discouraged the
            tap, when in fact anyone can open the episode and hear a 30-second
            preview. The MEDLEMSINDHOLD crown above already says what the
            episode is, and the lock now appears where it is actually true —
            over the disc in the player, once the preview runs out. */}
        {!!dur && (
          <View style={styles.durationPill}>
            <Text style={styles.durationPillText}>{dur}</Text>
          </View>
        )}
        {/* The web card reveals this on hover or when locked. A phone never
            hovers, so on the site's mobile view only locked cards show it. */}
        {locked && (
          <View style={styles.cardPlay}>
            <IconPlayerPlayFilled size={13} color={DARK} />
          </View>
        )}
      </View>
      <View style={styles.cardBody}>
        <Text style={styles.cardTitle} numberOfLines={1}>
          {item.title}
        </Text>
        {!!date && <Text style={styles.cardMeta}>{date}</Text>}
      </View>
    </Pressable>
  );
};

/**
 * Was the list header on the old native home. Renders nothing unless there is an
 * update to announce, so the screen matches the site the rest of the time.
 */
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

export default function HomeScreen() {
  const { data: rawItems = [], isLoading, isFetching, refetch, error } = useContent();
  const { data: profile } = useUserProfile();

  const mediaPlayer = useMediaPlayer();

  /* Prefetch — warms the caches the Fixtures section reads on open. */
  const userProfileId = useUserProfileId();
  const { data: latestRound } = useFixturesLatestRound();
  useProfile(userProfileId);
  useFixturesMatchdays({ roundNumber: latestRound?.number, seasonId: latestRound?.season_id, userId: userProfileId });
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  // The shared check — a legacy (Frisbii) member has is_legacy_member=true but
  // is_member=false, so `!!profile?.is_member` alone reads them as free.
  const isMember = useIsMember();

  const [refreshing, setRefreshing] = useState(false);
  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    refetch().finally(() => setRefreshing(false));
  }, [refetch]);
  const throttledRefresh = useMemo(() => throttle(handleRefresh, REFRESH_INTERVAL), [handleRefresh]);

  // Flatten to individual episodes so each card carries its own premium flag — a
  // collection card badges premium but plays its newest (often free) episode, so
  // a non-member could reach premium content "in full".
  const contentItems = useMemo(() => {
    const flat: Episode[] = [];
    const seen = new Set<number>();
    for (const item of rawItems) {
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
    const sorted = flat.sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
    // Free users see the four newest PREMIUM episodes — a teaser to convert them;
    // members get the latest episodes across the board.
    if (!isMember) return sorted.filter((e) => e.premium).slice(0, 4);
    return sorted.slice(0, 12);
  }, [rawItems, isMember]);

  /* Playback is unchanged: the episode goes straight to the dock, exactly as the
     old timeline cards did. (The web routes to /episode/[id] instead, because its
     player is mounted globally; here the sheet lives in the signed-in shell, so
     leaving the shell would hide it.) */
  const handlePlay = (item: Episode) => mediaPlayer.load(item);

  if (isLoading) return <View style={styles.page} />;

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

  const displayName = profile?.public_name || profile?.full_name || "Medlem";
  const firstName = displayName.trim().split(/\s+/)[0] || displayName;
  const today = new Date().toLocaleDateString("da-DK", { weekday: "long", day: "numeric", month: "long" }).toUpperCase();

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.pageContent}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing || isFetching} onRefresh={throttledRefresh} tintColor={GOLD} />}
    >
      <UpdateBanner />

      {/* Asks for notification permission in one line at the top, once. It
          replaces the purple nudge card that used to sit in the middle of the
          Fixtures page; see the component for why the launch-time OS prompt is
          not enough on its own. Renders nothing when permission is already
          granted or the question has been answered. */}
      <NotificationsPermissionBanner />

      <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
        {/* ── Header ───────────────────────────────────── */}
        <View style={styles.header}>
          <Text style={styles.eyebrow}>{today}</Text>
          <Text style={styles.h1}>Hej {firstName}</Text>
          <Text style={styles.subtitle}>
            {isMember
              ? "Velkommen tilbage!\nHer er dit medlemskort og dine fordele."
              : "Velkommen indenfor!\nSpil med i Fixtures & kig dig lidt omkring. Du kan også blive medlem og få adgang til det hele som PL-fan!"}
          </Text>
        </View>

        {/* ── Membership card + action cards ──────────────── */}
        {isMember ? (
          <View style={[styles.memberTop, isDesktop && styles.memberTopDesktop]}>
            {/* The card opens your player profile — fixtures stats, followers and the
                full membership card. The site has no such page, so the sidebar carries
                no row for it; tapping your own card is the way in, and it adds nothing
                to the layout the site does not have. */}
            <Pressable
              style={[styles.membershipCardWrap, isDesktop && styles.membershipCardWrapDesktop]}
              onPress={() => router.push("/account")}
              accessibilityRole="button"
              accessibilityLabel="Se din profil"
            >
              {!!profile && <MembershipCard profile={profile} showQr={false} />}
            </Pressable>
            <View style={[styles.memberActions, isDesktop && styles.memberActionsDesktop]}>
              <ActionCards isMember />
            </View>
          </View>
        ) : (
          <View style={[styles.topGrid, isDesktop && styles.topGridDesktop]}>
            <View style={styles.lockedCard}>
              <Image source={{ uri: webAsset("/images/pllogo.png") }} style={styles.lockedWatermark} resizeMode="contain" />
              <View style={styles.lockedIconWrap}>
                <IconLock size={20} color={GOLD} />
              </View>
              <Text style={styles.lockedTitle}>{"Her kunne dit\ndigitale medlemskort være."}</Text>
              {/* IAP disabled: the prompt and its button are commented out. The
                  locked card itself stays, so the card still reads as locked. */}
              {/* <Text style={styles.lockedSub}>{"Bliv medlem, aktivér dit medlemskort\n& få adgang til alle fordelene som medlem!"}</Text>
              <Pressable style={styles.lockedCta} onPress={() => {}}>
                <Text style={styles.lockedCtaText}>Bliv medlem</Text>
              </Pressable> */}
            </View>

            <View style={[styles.actionCol, isDesktop && styles.actionColDesktop]}>
              <ActionCards isMember={false} />
            </View>
          </View>
        )}

        {/* ── Section: latest episodes ─────────────────── */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{isMember ? "Seneste Afsnit" : "Seneste Medlemsindhold"}</Text>
          <Pressable style={styles.seeAll} onPress={() => router.push("/podcasts")}>
            <Text style={styles.seeAllText}>Se alle</Text>
            <IconArrowRight size={14} color={GOLD} />
          </Pressable>
        </View>

        <View style={[styles.grid, isDesktop && styles.gridDesktop]}>
          {contentItems.map((ep) => (
            <EpisodeCard key={`ep-${ep.id}`} item={ep} onPlay={handlePlay} isMember={isMember} />
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

// ── Styles ────────────────────────────────────────────────
const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.08)";

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: DARK,
  },
  pageContent: {
    flexGrow: 1,
    paddingBottom: 80,
  },
  inner: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  banner: {
    marginTop: 16,
  },
  errorScreen: {
    justifyContent: "center",
    alignItems: "center",
    gap: 16,
    paddingHorizontal: 24,
  },
  innerDesktop: {
    paddingHorizontal: 40,
    paddingTop: 32,
  },

  // ── Header ───────────────────────────────────────────────
  header: {
    marginBottom: 40,
  },
  eyebrow: {
    fontFamily: "InterSemiBold",
    fontSize: 11,
    letterSpacing: 1.5,
    color: GOLD,
    marginBottom: 4,
  },
  h1: {
    fontFamily: "Anton",
    fontSize: 34,
    color: CLOUD,
    marginBottom: 8,
  },
  subtitle: {
    fontFamily: "Inter",
    fontSize: 14,
    color: GRAY,
  },

  // ── Top grid: membership card + action cards ──────────────
  topGrid: {
    flexDirection: "column",
    gap: 24,
    marginBottom: 48,
  },
  topGridDesktop: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 24,
  },

  // ── Member top: embedded membership card + shortcuts ─────
  memberTop: {
    flexDirection: "column",
    gap: 24,
    marginBottom: 48,
  },
  memberTopDesktop: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 28,
  },
  membershipCardWrap: {
    width: "100%",
    alignItems: "center",
  },
  membershipCardWrapDesktop: {
    width: 340,
    flexShrink: 0,
    alignItems: "stretch",
    justifyContent: "center",
  },
  memberActions: {
    flexDirection: "column",
    gap: 16,
  },
  memberActionsDesktop: {
    flex: 1,
    justifyContent: "space-between",
    gap: 16,
  },

  // ── Locked (non-member) membership card ───────────────────
  lockedCard: {
    position: "relative",
    borderRadius: 18,
    padding: 36,
    minHeight: 268,
    justifyContent: "center",
    overflow: "hidden",
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: "#16101f",
    gap: 8,
  },
  lockedWatermark: {
    position: "absolute",
    right: -60,
    top: -40,
    width: 260,
    height: 260,
    opacity: 0.05,
  },
  lockedIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: "rgba(242,201,76,0.4)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  lockedTitle: {
    fontFamily: "Anton",
    fontSize: 22,
    lineHeight: 28,
    ...antonLineBox(22, 28, 10),
    color: CLOUD,
  },
  lockedSub: {
    fontFamily: "Inter",
    fontSize: 13.5,
    lineHeight: 21,
    color: GRAY,
    marginBottom: 22,
    maxWidth: 380,
  },
  lockedCta: {
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: GOLD,
    borderRadius: 24,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  lockedCtaText: {
    fontFamily: "InterSemiBold",
    fontSize: 13,
    color: GOLD,
    letterSpacing: 0.5,
  },

  actionCol: {
    flexDirection: "column",
    gap: 16,
  },
  actionColDesktop: {
    flex: 1,
  },
  actionCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    backgroundColor: PANEL,
    borderRadius: 16,
    padding: 20,
  },
  actionIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BORDER,
    alignItems: "center",
    justifyContent: "center",
  },
  actionTextWrap: {
    flex: 1,
  },
  actionTitle: {
    fontFamily: "InterSemiBold",
    fontSize: 15,
    color: CLOUD,
    marginBottom: 2,
  },
  actionSub: {
    fontFamily: "Inter",
    fontSize: 12,
    color: GRAY,
  },

  // ── Section header ───────────────────────────────────────
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 22,
  },
  sectionTitle: {
    fontFamily: "Anton",
    fontSize: 20,
    letterSpacing: 0.5,
    color: CLOUD,
  },
  seeAll: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  seeAllText: {
    fontFamily: "InterSemiBold",
    fontSize: 12,
    color: GOLD,
  },

  // ── Grid ─────────────────────────────────────────────────
  // Single stretched column so cards fill the width, as on the site's phone view.
  grid: {
    flexDirection: "column",
    gap: 16,
  },
  gridDesktop: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 24,
  },

  // ── Card ─────────────────────────────────────────────────
  card: {
    backgroundColor: PANEL,
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "transparent",
  },
  cardImageWrap: {
    position: "relative",
    overflow: "hidden",
    /* The web file declares `height: 150` but then overrides it in a `_web` block
       with `aspectRatio: 16/10; height: auto`. `_web` blocks are not
       breakpoint-scoped, so the browser uses the ratio at phone width too —
       150px would render these cards noticeably shorter than on the site. */
    width: "100%",
    aspectRatio: 16 / 10,
  },
  cardImage: {
    width: "100%",
    height: "100%",
  },
  premiumBadge: {
    position: "absolute",
    top: 10,
    left: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: GOLD,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 6,
  },
  premiumBadgeText: {
    fontFamily: "Anton",
    fontSize: 10,
    color: DARK,
    letterSpacing: 0.7,
  },
  lockBadge: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "rgba(14,10,22,0.85)",
    borderWidth: 1,
    borderColor: "rgba(242,201,76,0.4)",
    alignItems: "center",
    justifyContent: "center",
  },
  durationPill: {
    position: "absolute",
    bottom: 10,
    right: 10,
    backgroundColor: "rgba(0,0,0,0.7)",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 4,
  },
  durationPillText: {
    fontFamily: "InterSemiBold",
    fontSize: 10,
    color: CLOUD,
  },
  cardPlay: {
    position: "absolute",
    bottom: 10,
    left: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: CLOUD,
    alignItems: "center",
    justifyContent: "center",
  },
  cardBody: {
    padding: 16,
  },
  cardTitle: {
    fontFamily: "InterSemiBold",
    fontSize: 15,
    color: CLOUD,
  },
  cardMeta: {
    fontFamily: "Inter",
    fontSize: 11,
    color: GRAY,
    marginTop: 4,
  },
});
