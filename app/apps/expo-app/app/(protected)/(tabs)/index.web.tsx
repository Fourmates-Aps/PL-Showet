import { useContent } from "@/api/content";
import { useUserProfile } from "@/api/profile";
import { useActiveEntitlement } from "@/api/subscription";
import { Avatar } from "@/components/Avatar";
import { useMediaPlayer } from "@/components/mediaPlayer/useMediaPlayer";
import { hasVideo, useVideoOverlay } from "@/components/mediaPlayer/videoOverlay/videoOverlay";
import { MembershipCardModal } from "@/components/member/MembershipCardModal";
import { clubs } from "@/types/club";
import { Collection, Episode, TimelineContent } from "@/types/Content";
import { formatTime } from "@/utils/formatTime";
import { IconArrowRight, IconChevronRight, IconCrown, IconGift, IconLock, IconPlayerPlayFilled, IconTag } from "@tabler/icons-react-native";
import { router } from "expo-router";
import { useMemo, useState } from "react";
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
const EpisodeCard = ({
  item,
  onPlay,
  isMember,
}: {
  item: Episode | Collection;
  onPlay: (item: Episode | Collection) => void;
  isMember: boolean;
}) => {
  const [hover, setHover] = useState(false);
  const thumb = getThumbnail(item);
  const dur = getFormattedDuration(item);
  const premium = getIsPremium(item);
  const date = getDate(item);
  const locked = premium && !isMember;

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
            <IconCrown size={12} color={DARK} />
            <Text style={styles.premiumBadgeText}>MEDLEMSINDHOLD</Text>
          </View>
        )}
        {locked && (
          <View style={styles.lockBadge}>
            <IconLock size={13} color={GOLD} />
          </View>
        )}
        {!!dur && (
          <View style={styles.durationPill}>
            <Text style={styles.durationPillText}>{dur}</Text>
          </View>
        )}
        <View style={[styles.cardPlay, (hover || locked) && styles.cardPlayHover]}>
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
  const [cardOpen, setCardOpen] = useState(false);
  const [cardHover, setCardHover] = useState(false);
  const isMember = !!profile?.is_member;

  // Flatten to individual episodes so each card carries its own premium flag — a
  // collection card badges premium but plays its newest (often free) episode, so
  // a non-member could hear premium content "in full". As episodes, premium ones
  // render locked and hit the 30s preview cap; free ones play in full.
  const contentItems = useMemo(() => {
    const flat: Episode[] = [];
    const seen = new Set<number>();
    for (const item of rawItems) {
      if (isCollection(item)) {
        for (const ep of item.episodes) if (!seen.has(ep.id)) (seen.add(ep.id), flat.push(ep));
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

  const handlePlay = (item: Episode | Collection) => {
    const episode = isEpisode(item) ? item : item.episodes[0];
    if (!episode) return;
    // Video episodes open the full player; audio keeps the docked bar.
    if (hasVideo(episode)) return videoOverlay.openVideo(episode);
    /* Queue the shown episodes so playback continues after this one. */
    mediaPlayer.load(episode, { queue: contentItems });
  };

  if (isLoading) return <View style={styles.page} />;

  const displayName = profile?.public_name || profile?.full_name || "Medlem";
  const firstName = displayName.trim().split(/\s+/)[0] || displayName;
  const today = new Date().toLocaleDateString("da-DK", { weekday: "long", day: "numeric", month: "long" }).toUpperCase();
  const tierLabel = "Premium Medlem";
  const memberNumber = memberNumberFor(profile?.id);
  const validUntil = activeEntitlement?.expirationDate
    ? new Date(activeEntitlement.expirationDate).toLocaleDateString("da-DK", { day: "2-digit", month: "2-digit", year: "numeric" })
    : "—";
  // Personalise the card's background watermark with the member's own club
  // crest when they've picked one; falls back to the PL Showet crest.
  const fanClub = profile?.fan_of ? clubs[profile.fan_of as keyof typeof clubs] : null;
  const watermarkSource = fanClub?.logo ?? { uri: "/images/pllogo.png" };

  return (
    <>
      <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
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
          <View style={[styles.topGrid, isDesktop && styles.topGridDesktop]}>
            {isMember ? (
              <Pressable
                style={[styles.memberCard, isDesktop && styles.memberCardDesktop]}
                onPress={() => setCardOpen(true)}
                onHoverIn={() => setCardHover(true)}
                onHoverOut={() => setCardHover(false)}
              >
                <LinearGradient
                  colors={["#cc2b2b", "#8b0000"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.memberCardBg}
                />
                <Image source={watermarkSource} style={styles.memberWatermark} resizeMode="contain" />
                <View style={[styles.memberSheen, cardHover && styles.memberSheenActive]} pointerEvents="none" />

                <View style={styles.memberBrand}>
                  <Image source={{ uri: "/images/pllogo.png" }} style={styles.memberBrandCrest} resizeMode="contain" />
                  <Text style={styles.memberBrandWordmark}>PL SHOWET</Text>
                </View>

                <Text style={[styles.memberHint, cardHover && styles.memberHintActive]}>SE MEDLEMSKORT →</Text>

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
                  <View style={[styles.memberAvatarRing, isDesktop && styles.memberAvatarRingDesktop]}>
                    <Avatar profile={profile ?? null} size="xxl" />
                  </View>
                </View>
              </Pressable>
            ) : (
              <Pressable style={[styles.lockedCard, isDesktop && styles.memberCardDesktop]} onPress={() => router.push("/priser" as any)}>
                <Image source={{ uri: "/images/pllogo.png" }} style={styles.lockedWatermark} resizeMode="contain" />
                <View style={styles.lockedIconWrap}>
                  <IconLock size={20} color={GOLD} />
                </View>
                <Text style={styles.lockedTitle}>{"Her kunne dit\ndigitale medlemskort være."}</Text>
                <Text style={styles.lockedSub}>{"Bliv medlem, aktivér dit medlemskort\n& få adgang til alle fordelene som medlem!"}</Text>
                <Pressable style={styles.lockedCta} onPress={() => router.push("/priser" as any)}>
                  <Text style={styles.lockedCtaText}>Bliv medlem</Text>
                </Pressable>
              </Pressable>
            )}

            <View style={[styles.actionCol, isDesktop && styles.actionColDesktop]}>
              <Pressable
                style={styles.actionCard}
                onPress={() => router.push((isMember ? "/rabatkoder" : "/priser") as any)}
              >
                <View style={styles.actionIconWrap}>
                  {isMember ? <IconTag size={20} color={GOLD} /> : <IconLock size={18} color={GOLD} />}
                </View>
                <View style={styles.actionTextWrap}>
                  <Text style={styles.actionTitle}>Rabatkoder</Text>
                  <Text style={styles.actionSub}>
                    {isMember ? "Se dine eksklusive medlemsrabatter" : "Bliv medlem for at få adgang til eksklusive rabatter"}
                  </Text>
                </View>
                <IconChevronRight size={18} color={GOLD} />
              </Pressable>
              <Pressable
                style={styles.actionCard}
                onPress={() => router.push((isMember ? "/lykkehjul" : "/priser") as any)}
              >
                <View style={styles.actionIconWrap}>
                  {isMember ? <IconGift size={20} color={GOLD} /> : <IconLock size={18} color={GOLD} />}
                </View>
                <View style={styles.actionTextWrap}>
                  <Text style={styles.actionTitle}>Lykkehjul</Text>
                  <Text style={styles.actionSub}>
                    {isMember
                      ? "Drej hjulet og vind fede præmier hver uge"
                      : "Bliv medlem for at dreje lykkehjulet og vinde fede præmier"}
                  </Text>
                </View>
                <IconChevronRight size={18} color={GOLD} />
              </Pressable>
            </View>
          </View>

          {/* ── Section: latest episodes ─────────────────── */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{isMember ? "Seneste Afsnit" : "Seneste Medlemsindhold"}</Text>
            <Pressable style={styles.seeAll} onPress={() => router.push("/podcasts" as any)}>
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
      {!!profile && <MembershipCardModal visible={cardOpen} onClose={() => setCardOpen(false)} profile={profile} />}
    </>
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
    _web: { boxShadow: "0 24px 56px rgba(60,0,0,0.45)" as any, cursor: "pointer" as any, transition: "transform 0.2s ease, box-shadow 0.2s ease" as any },
  },
  memberCardDesktop: {},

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
    _web: { cursor: "pointer" as any },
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
    color: CLOUD,
    marginBottom: 10,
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
    _web: { cursor: "pointer" as any },
  },
  lockedCtaText: {
    fontFamily: "InterSemiBold",
    fontSize: 13,
    color: GOLD,
    letterSpacing: 0.5,
  },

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
  memberSheen: {
    position: "absolute",
    top: -40,
    bottom: -40,
    left: "-30%" as any,
    width: "35%" as any,
    backgroundColor: "rgba(242,201,76,0.28)",
    _web: {
      transform: "skewX(-18deg) translateX(-140%)" as any,
      transition: "transform 0.7s cubic-bezier(0.22,1,0.36,1)" as any,
    },
  },
  memberSheenActive: {
    _web: { transform: "skewX(-18deg) translateX(380%)" as any },
  },
  memberHint: {
    position: "absolute",
    top: 36,
    right: 36,
    fontFamily: "InterSemiBold",
    fontSize: 10,
    letterSpacing: 1.2,
    color: "rgba(242,201,76,0.6)",
    opacity: 0,
    _web: { transition: "opacity 0.2s ease, transform 0.2s ease" as any, transform: "translateX(-4px)" as any },
  },
  memberHintActive: {
    opacity: 1,
    _web: { transform: "translateX(0)" as any },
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
    fontFamily: "Anton",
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
    alignItems: "center",
    justifyContent: "space-between",
  },
  memberInfo: { flexShrink: 1 },
  memberTierLabel: {
    fontFamily: "InterSemiBold",
    fontSize: 11,
    letterSpacing: 1.5,
    color: GOLD,
    marginBottom: 6,
  },
  memberName: {
    fontFamily: "Anton",
    fontSize: 27,
    color: CLOUD,
    marginBottom: 18,
  },
  memberDetails: {
    flexDirection: "row",
    gap: 40,
  },
  memberDetailLabel: {
    fontFamily: "InterSemiBold",
    fontSize: 10,
    letterSpacing: 1,
    color: "rgba(255,255,255,0.7)",
    marginBottom: 4,
  },
  memberDetailValue: {
    fontFamily: "Inter",
    fontSize: 14,
    color: CLOUD,
  },
  memberAvatarRing: {
    padding: 3,
    marginTop: 20,
    borderRadius: 54,
    backgroundColor: GOLD,
    alignSelf: "center",
    flexShrink: 0,
    _web: { boxShadow: "0 8px 20px rgba(0,0,0,0.35)" as any },
  },
  memberAvatarRingDesktop: {
    marginTop: 0,
    marginLeft: 32,
  },

  actionCol: {
    flexDirection: "column",
    gap: 16,
  },
  actionColDesktop: {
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
    _web: { cursor: "pointer" as any },
  },
  seeAllText: {
    fontFamily: "InterSemiBold",
    fontSize: 12,
    color: GOLD,
  },

  // ── Grid ─────────────────────────────────────────────────
  // Mobile-first: single stretched column (cards fill the width). Desktop
  // switches to an auto-fill CSS grid. The old base used flex-wrap with no card
  // width, so each card shrank to its title's intrinsic width — inconsistent,
  // some tiny.
  grid: {
    flexDirection: "column",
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
    // Web drives height from the 16:10 aspect ratio so full-width mobile cards and
    // narrower desktop grid cells both stay proportional; native keeps a fixed height.
    _web: { aspectRatio: "16/10" as any, height: "auto" as any, width: "100%" as any },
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
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: GOLD,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 6,
    boxShadow: "0 2px 8px rgba(0,0,0,0.35)",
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
