import { useContent } from "@/api/content";
import { useUserProfile } from "@/api/profile";
import { useActiveEntitlement } from "@/api/subscription";
import { Avatar } from "@/components/Avatar";
import { useMediaPlayer } from "@/components/mediaPlayer/useMediaPlayer";
import { hasVideo, useVideoOverlay } from "@/components/mediaPlayer/videoOverlay/videoOverlay";
import { clubs } from "@/types/club";
import { Collection, Episode, TimelineContent } from "@/types/Content";
import { formatTime } from "@/utils/formatTime";
import { IconArrowRight, IconChevronRight, IconGift, IconPlayerPlayFilled, IconTag } from "@tabler/icons-react-native";
import { router } from "expo-router";
import { useState } from "react";
// eslint-disable-next-line no-restricted-imports -- web-only feed uses RN Text directly (matches sibling web screens); the themed @/components/text/Text isn't needed here.
import { Image, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet } from "react-native-unistyles";

// ── Type helpers ──────────────────────────────────────────
const isEpisode = (item: TimelineContent): item is Episode => "playback_id" in item && !("episodes" in item);
const isCollection = (item: TimelineContent): item is Collection => "episodes" in item;

const getThumbnail = (item: Episode | Collection): string => {
  if (isCollection(item)) {
    const ep = item.episodes[0];
    if (!ep) return "";
    return (ep.image ?? `https://image.mux.com/${ep.playback_id}/thumbnail.png?time=0`) as string;
  }
  return (item.image ?? `https://image.mux.com/${item.playback_id}/thumbnail.png?time=0`) as string;
};

const getTitle = (item: Episode | Collection): string => (isCollection(item) ? (item.data.name ?? "") : (item.title ?? ""));
const getFormattedDuration = (item: Episode | Collection): string | null => (isCollection(item) ? null : formatTime(item.duration));
const getIsPremium = (item: Episode | Collection): boolean => (isCollection(item) ? item.episodes.some((e) => e.premium) : item.premium);

const getDate = (item: Episode | Collection): string | null => {
  const iso = isCollection(item) ? item.episodes[0]?.created_at : item.created_at;
  if (!iso) return null;
  return new Date(iso).toLocaleDateString("da-DK", { day: "numeric", month: "short", year: "numeric" });
};

// Short synthetic member number derived from the profile id — same scheme
// used on the account dashboard, just without the year prefix (matches the
// "#PLS-28473" reference format).
const memberNumberFor = (id?: string | null) => {
  if (!id) return "—";
  const n = parseInt(id.replace(/-/g, "").slice(-5), 16) % 100000;
  return `#PLS-${String(n).padStart(5, "0")}`;
};

// ── Episode card (own hover state for the lift/border) ─────
const EpisodeCard = ({ item, onPlay }: { item: Episode | Collection; onPlay: (item: Episode | Collection) => void }) => {
  const [hover, setHover] = useState(false);
  const thumb = getThumbnail(item);
  const dur = getFormattedDuration(item);
  const premium = getIsPremium(item);
  const date = getDate(item);

  return (
    <Pressable
      style={[styles.card, hover && styles.cardHover]}
      onPress={() => onPlay(item)}
      onHoverIn={() => setHover(true)}
      onHoverOut={() => setHover(false)}
    >
      <View style={styles.cardImageWrap}>
        {!!thumb && <Image source={{ uri: thumb }} style={styles.cardImage} resizeMode="cover" />}
        {premium && (
          <View style={styles.premiumBadge}>
            <Text style={styles.premiumBadgeText}>PREMIUM</Text>
          </View>
        )}
        {!!dur && (
          <View style={styles.durationPill}>
            <Text style={styles.durationPillText}>{dur}</Text>
          </View>
        )}
        <View style={[styles.cardPlay, hover && styles.cardPlayHover]}>
          <IconPlayerPlayFilled size={13} color="#0E0A16" />
        </View>
      </View>
      <View style={styles.cardBody}>
        <Text style={styles.cardTitle} numberOfLines={1}>
          {getTitle(item)}
        </Text>
        {!!date && <Text style={styles.cardMeta}>{date}</Text>}
      </View>
    </Pressable>
  );
};

// ── Component ─────────────────────────────────────────────
export default function HomeFeed() {
  const { data: rawItems = [], isLoading } = useContent();
  const { data: profile } = useUserProfile();
  const { data: activeEntitlement } = useActiveEntitlement();
  const mediaPlayer = useMediaPlayer();
  const videoOverlay = useVideoOverlay();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  const contentItems = rawItems.filter((item) => isEpisode(item) || isCollection(item)) as (Episode | Collection)[];

  const handlePlay = (item: Episode | Collection) => {
    const episode = isEpisode(item) ? item : item.episodes[0];
    if (!episode) return;
    // Video episodes open the full player; audio keeps the docked bar.
    if (hasVideo(episode)) videoOverlay.openVideo(episode);
    else mediaPlayer.load(episode);
  };

  if (isLoading) return <View style={styles.page} />;

  const displayName = profile?.public_name || profile?.full_name || "Medlem";
  const today = new Date().toLocaleDateString("da-DK", { weekday: "long", day: "numeric", month: "long" }).toUpperCase();
  const tierLabel = profile?.is_member ? "Premium Medlem" : "Gratis Medlem";
  const memberNumber = memberNumberFor(profile?.id);
  const validUntil = activeEntitlement?.expirationDate
    ? new Date(activeEntitlement.expirationDate).toLocaleDateString("da-DK", { day: "2-digit", month: "2-digit", year: "numeric" })
    : "—";
  // Personalise the card's background watermark with the member's own club
  // crest when they've picked one; falls back to the PL Showet crest.
  const fanClub = profile?.fan_of ? clubs[profile.fan_of as keyof typeof clubs] : null;
  const watermarkSource = fanClub?.logo ?? { uri: "/images/pllogo.png" };

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
      <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
        {/* ── Header ───────────────────────────────────── */}
        <View style={styles.header}>
          <Text style={styles.eyebrow}>{today}</Text>
          <Text style={styles.h1}>Hej {displayName}</Text>
          <Text style={styles.subtitle}>Velkommen tilbage! Her er dit medlemskort og dine fordele.</Text>
        </View>

        {/* ── Membership card + action cards ──────────────── */}
        <View style={[styles.topGrid, isDesktop && styles.topGridDesktop]}>
          <View style={[styles.memberCard, isDesktop && styles.memberCardDesktop]}>
            <LinearGradient
              colors={["#cc2b2b", "#8b0000"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.memberCardBg}
            />
            <Image source={watermarkSource} style={styles.memberWatermark} resizeMode="contain" />

            <View style={styles.memberBrand}>
              <Image source={{ uri: "/images/pllogo.png" }} style={styles.memberBrandCrest} resizeMode="contain" />
              <Text style={styles.memberBrandWordmark}>PL SHOWET</Text>
            </View>

            <View style={[styles.memberBottomRow, isDesktop && styles.memberBottomRowDesktop]}>
              <View style={styles.memberInfo}>
                <Text style={styles.memberTierLabel}>{tierLabel}</Text>
                <Text style={styles.memberName} numberOfLines={1}>
                  {displayName}
                </Text>
                <View style={styles.memberDetails}>
                  <View>
                    <Text style={styles.memberDetailLabel}>Medlemsnr.</Text>
                    <Text style={styles.memberDetailValue}>{memberNumber}</Text>
                  </View>
                  <View>
                    <Text style={styles.memberDetailLabel}>Gyldig til</Text>
                    <Text style={styles.memberDetailValue}>{validUntil}</Text>
                  </View>
                </View>
              </View>
              <View style={styles.memberAvatarRing}>
                <Avatar profile={profile ?? null} size="xxl" />
              </View>
            </View>
          </View>

          <View style={styles.actionCol}>
            <Pressable style={styles.actionCard} onPress={() => router.push("/settings" as any)}>
              <View style={styles.actionIconWrap}>
                <IconTag size={20} color="#F2C94C" />
              </View>
              <View style={styles.actionTextWrap}>
                <Text style={styles.actionTitle}>Rabatkoder</Text>
                <Text style={styles.actionSub}>Se dine eksklusive medlemsrabatter</Text>
              </View>
              <IconChevronRight size={18} color="#F2C94C" />
            </Pressable>
            <Pressable style={styles.actionCard} onPress={() => router.push("/fixtures/prizes" as any)}>
              <View style={styles.actionIconWrap}>
                <IconGift size={20} color="#F2C94C" />
              </View>
              <View style={styles.actionTextWrap}>
                <Text style={styles.actionTitle}>Lodtrækninger</Text>
                <Text style={styles.actionSub}>Se dine aktuelle lodtrækninger og vind fede præmier</Text>
              </View>
              <IconChevronRight size={18} color="#F2C94C" />
            </Pressable>
          </View>
        </View>

        {/* ── Section: latest episodes ─────────────────── */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Seneste Afsnit</Text>
          <Pressable style={styles.seeAll} onPress={() => router.push("/podcasts" as any)}>
            <Text style={styles.seeAllText}>Se alle</Text>
            <IconArrowRight size={14} color="#F2C94C" />
          </Pressable>
        </View>

        <View style={[styles.grid, isDesktop && styles.gridDesktop]}>
          {contentItems.map((item) => {
            const key = isEpisode(item) ? `ep-${item.id}` : `col-${item.data.id}`;
            return <EpisodeCard key={key} item={item} onPlay={handlePlay} />;
          })}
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
  innerDesktop: {
    _web: {
      maxWidth: 1240,
      marginHorizontal: "auto" as any,
      width: "100%",
      paddingHorizontal: 40,
      paddingTop: 32,
    },
  },

  // ── Header ───────────────────────────────────────────────
  header: {
    marginBottom: 40,
  },
  eyebrow: {
    fontFamily: "LatoBold",
    fontSize: 11,
    letterSpacing: 1.5,
    color: GOLD,
    marginBottom: 4,
  },
  h1: {
    fontFamily: "GoboldBold",
    fontSize: 34,
    color: CLOUD,
    marginBottom: 8,
  },
  subtitle: {
    fontFamily: "Lato",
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
    _web: {
      display: "grid" as any,
      gridTemplateColumns: "2fr 1fr" as any,
      gap: 24,
    },
  },
  memberCard: {
    position: "relative",
    borderRadius: 18,
    padding: 36,
    minHeight: 268,
    justifyContent: "space-between",
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(242,201,76,0.3)",
    backgroundColor: "#8b0000",
    _web: { boxShadow: "0 24px 56px rgba(60,0,0,0.45)" as any },
  },
  memberCardDesktop: {},
  memberCardBg: {
    ...StyleSheet.absoluteFillObject,
  },
  memberWatermark: {
    position: "absolute",
    right: -70,
    bottom: -70,
    width: 320,
    height: 320,
    opacity: 0.18,
  },
  memberBrand: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  memberBrandCrest: {
    width: 34,
    height: 34,
  },
  memberBrandWordmark: {
    fontFamily: "GoboldBold",
    fontSize: 16,
    letterSpacing: 0.5,
    color: CLOUD,
  },
  memberBottomRow: {
    flexDirection: "column",
    gap: 24,
  },
  memberBottomRowDesktop: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
  },
  memberInfo: {},
  memberTierLabel: {
    fontFamily: "LatoBold",
    fontSize: 11,
    letterSpacing: 1.5,
    color: GOLD,
    marginBottom: 6,
  },
  memberName: {
    fontFamily: "GoboldBold",
    fontSize: 27,
    color: CLOUD,
    marginBottom: 18,
  },
  memberDetails: {
    flexDirection: "row",
    gap: 40,
  },
  memberDetailLabel: {
    fontFamily: "LatoBold",
    fontSize: 10,
    letterSpacing: 1,
    color: "rgba(255,255,255,0.7)",
    marginBottom: 4,
  },
  memberDetailValue: {
    fontFamily: "Lato",
    fontSize: 14,
    color: CLOUD,
  },
  memberAvatarRing: {
    padding: 3,
    borderRadius: 54,
    backgroundColor: GOLD,
    _web: { boxShadow: "0 8px 20px rgba(0,0,0,0.35)" as any },
  },

  actionCol: {
    flexDirection: "column",
    gap: 16,
    _web: { height: "100%" as any },
  },
  actionCard: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    backgroundColor: PANEL,
    borderRadius: 16,
    padding: 20,
    _web: { cursor: "pointer" as any, transition: "background-color 0.15s ease" as any },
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
    fontFamily: "LatoBold",
    fontSize: 15,
    color: CLOUD,
    marginBottom: 2,
  },
  actionSub: {
    fontFamily: "Lato",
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
    fontFamily: "GoboldBold",
    fontSize: 20,
    letterSpacing: 0.5,
    color: CLOUD,
  },
  seeAll: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    _web: { cursor: "pointer" as any },
  },
  seeAllText: {
    fontFamily: "LatoBold",
    fontSize: 12,
    color: GOLD,
  },

  // ── Grid ─────────────────────────────────────────────────
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
  },
  gridDesktop: {
    _web: {
      display: "grid" as any,
      gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))" as any,
      gap: 24,
    },
  },

  // ── Card ─────────────────────────────────────────────────
  card: {
    backgroundColor: PANEL,
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "transparent",
    _web: {
      cursor: "pointer" as any,
      transition: "border-color 0.2s ease" as any,
    },
  },
  cardHover: {
    borderColor: GOLD,
  },
  cardImageWrap: {
    position: "relative",
    overflow: "hidden",
    _web: { aspectRatio: "16/10" as any },
    height: 150,
  },
  cardImage: {
    width: "100%",
    height: "100%",
  },
  premiumBadge: {
    position: "absolute",
    top: 10,
    left: 10,
    backgroundColor: GOLD,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 4,
  },
  premiumBadgeText: {
    fontFamily: "LatoBold",
    fontSize: 8,
    color: DARK,
    letterSpacing: 1,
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
    fontFamily: "LatoBold",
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
    opacity: 0,
    _web: { transition: "opacity 0.2s ease, transform 0.2s ease" as any },
  },
  cardPlayHover: {
    opacity: 1,
    _web: { transform: "scale(1.1)" as any },
  },
  cardBody: {
    padding: 16,
  },
  cardTitle: {
    fontFamily: "LatoBold",
    fontSize: 15,
    color: CLOUD,
  },
  cardMeta: {
    fontFamily: "Lato",
    fontSize: 11,
    color: GRAY,
    marginTop: 4,
  },
});
