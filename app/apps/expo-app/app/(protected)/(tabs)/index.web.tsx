import { useContent } from "@/api/content";
import { useUserProfile } from "@/api/profile";
import { useMediaPlayer } from "@/components/mediaPlayer/useMediaPlayer";
import { hasVideo, useVideoOverlay } from "@/components/mediaPlayer/videoOverlay/videoOverlay";
import { Collection, Episode, TimelineContent } from "@/types/Content";
import { formatTime } from "@/utils/formatTime";
import { router } from "expo-router";
import { useEffect, useState } from "react";
// eslint-disable-next-line no-restricted-imports -- web-only feed uses RN Text directly (matches sibling web screens); the themed @/components/text/Text isn't needed here.
import { Image, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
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

const getOverline = (item: Episode | Collection): string | null => {
  if (isCollection(item)) {
    const n = item.episodes.length;
    return n > 1 ? `${n} AFSNIT` : "SERIE";
  }
  if (item.tag) return item.tag.toUpperCase();
  if (item.episode != null) return `EP. ${item.episode}`;
  return null;
};

const getDate = (item: Episode | Collection): string | null => {
  const iso = isCollection(item) ? item.episodes[0]?.created_at : item.created_at;
  if (!iso) return null;
  return new Date(iso).toLocaleDateString("da-DK", { day: "numeric", month: "short", year: "numeric" });
};

const greetingFor = (hour: number) => (hour < 10 ? "God morgen" : hour < 17 ? "God eftermiddag" : "God aften");

// ── Episode card (own hover state for the lift/border) ─────
const EpisodeCard = ({ item, onPlay }: { item: Episode | Collection; onPlay: (item: Episode | Collection) => void }) => {
  const [hover, setHover] = useState(false);
  const thumb = getThumbnail(item);
  const dur = getFormattedDuration(item);
  const premium = getIsPremium(item);
  const overline = getOverline(item);
  const date = getDate(item);

  return (
    <Pressable
      style={[styles.card, hover && styles.cardHover]}
      onPress={() => onPlay(item)}
      onHoverIn={() => setHover(true)}
      onHoverOut={() => setHover(false)}
    >
      <View style={styles.cardImageWrap}>
        {!!thumb && <Image source={{ uri: thumb }} style={[styles.cardImage, hover && styles.cardImageHover]} resizeMode="cover" />}
        <View style={styles.cardImageScrim} />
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
          <Text style={styles.cardPlayIcon}>▶</Text>
        </View>
      </View>
      <View style={styles.cardBody}>
        {!!overline && <Text style={styles.cardOverline}>{overline}</Text>}
        <Text style={styles.cardTitle} numberOfLines={2}>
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
  const mediaPlayer = useMediaPlayer();
  const videoOverlay = useVideoOverlay();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  useEffect(() => {
    if (typeof document === "undefined") return;
    const el = document.createElement("style");
    el.setAttribute("data-pls-home", "");
    el.textContent = `
      @keyframes plsPulse {
        0%, 100% { box-shadow: 0 0 0 0 rgba(223,181,12,0.45); }
        55% { box-shadow: 0 0 0 14px rgba(223,181,12,0); }
      }
      @media (prefers-reduced-motion: reduce) {
        [style*="plsPulse"] { animation: none !important; }
      }
    `;
    document.head.appendChild(el);
    return () => {
      document.querySelector("style[data-pls-home]")?.remove();
    };
  }, []);

  const contentItems = rawItems.filter((item) => isEpisode(item) || isCollection(item)) as (Episode | Collection)[];
  const [hero, ...rest] = contentItems;

  const handlePlay = (item: Episode | Collection) => {
    const episode = isEpisode(item) ? item : item.episodes[0];
    if (!episode) return;
    // Video episodes open the full player; audio keeps the docked bar.
    if (hasVideo(episode)) videoOverlay.openVideo(episode);
    else mediaPlayer.load(episode);
  };

  const scrollToLatest = () => {
    if (typeof document !== "undefined") document.getElementById("pls-latest")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // "Alle afsnit" → the featured show's full episode list. Falls back to an
  // episode's parent series, or scrolls to the grid when there's no series.
  const q = (s?: string | null) => encodeURIComponent(s ?? "");
  const openAllEpisodes = (item: Episode | Collection) => {
    if (isCollection(item)) {
      router.push(
        `/collection?id=${q(item.data.id)}&image=${q(item.data.image)}&name=${q(item.data.name)}&description=${q(item.data.description)}`,
      );
    } else if (item.collection) {
      router.push(`/collection?id=${q(item.collection)}`);
    } else {
      scrollToLatest();
    }
  };

  if (isLoading || !hero) return <View style={styles.page} />;

  const heroThumb = getThumbnail(hero);
  const heroTitle = getTitle(hero);
  const heroDur = getFormattedDuration(hero);
  const heroDate = getDate(hero);
  const heroPremium = getIsPremium(hero);
  const heroOverline = getOverline(hero);

  const firstName = (profile?.public_name || profile?.full_name || "").trim().split(/\s+/)[0] ?? "";
  const hour = new Date().getHours();
  const greeting = greetingFor(hour);
  const today = new Date().toLocaleDateString("da-DK", { weekday: "long", day: "numeric", month: "long" }).toUpperCase();

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
      <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
        {/* ── Greeting ─────────────────────────────────── */}
        <View style={styles.greetRow}>
          <View style={styles.greetTextWrap}>
            <Text style={styles.greetEyebrow}>{today}</Text>
            <Text style={styles.greetTitle} numberOfLines={1}>
              {greeting}
              {firstName ? `, ${firstName}` : ""}
            </Text>
          </View>
        </View>

        {/* ── Cinematic hero ───────────────────────────── */}
        <Pressable style={[styles.hero, isDesktop && styles.heroDesktop]} onPress={() => handlePlay(hero)}>
          {!!heroThumb && <Image source={{ uri: heroThumb }} style={styles.heroImg} resizeMode="cover" />}
          <View style={styles.heroScrimBottom} />
          <View style={styles.heroScrimLeft} />

          <View style={[styles.heroContent, isDesktop && styles.heroContentDesktop]}>
            <Text style={styles.heroEyebrow}>{heroOverline ?? "SENESTE AFSNIT"}</Text>
            <Text style={[styles.heroTitle, isDesktop && styles.heroTitleDesktop]} numberOfLines={3}>
              {heroTitle}
            </Text>

            <View style={styles.heroMeta}>
              {heroPremium && (
                <View style={styles.heroPremium}>
                  <Text style={styles.heroPremiumText}>PREMIUM</Text>
                </View>
              )}
              {!!heroDate && <Text style={styles.heroMetaText}>{heroDate}</Text>}
              {!!heroDur && (
                <>
                  <Text style={styles.heroMetaDot}>•</Text>
                  <Text style={styles.heroMetaText}>{heroDur}</Text>
                </>
              )}
            </View>

            <View style={styles.heroButtons}>
              <Pressable
                style={styles.playPill}
                onPress={(e) => {
                  e.stopPropagation?.();
                  handlePlay(hero);
                }}
              >
                <View style={styles.playPillIconWrap}>
                  <Text style={styles.playPillIcon}>▶</Text>
                </View>
                <Text style={styles.playPillLabel}>Afspil afsnit</Text>
              </Pressable>
              <Pressable
                style={styles.ghostBtn}
                onPress={(e) => {
                  e.stopPropagation?.();
                  openAllEpisodes(hero);
                }}
              >
                <Text style={styles.ghostBtnLabel}>Alle afsnit</Text>
              </Pressable>
            </View>
          </View>
        </Pressable>

        {/* ── Section: recent episodes ─────────────────── */}
        <View style={styles.sectionHeader} nativeID="pls-latest">
          <Text style={styles.sectionTitle}>Seneste afsnit</Text>
          <Pressable style={styles.seeAll} onPress={scrollToLatest}>
            <Text style={styles.seeAllText}>Se alle</Text>
            <Text style={styles.seeAllArrow}>→</Text>
          </Pressable>
        </View>

        <View style={[styles.grid, isDesktop && styles.gridDesktop]}>
          {rest.map((item) => {
            const key = isEpisode(item) ? `ep-${item.id}` : `col-${item.data.id}`;
            return <EpisodeCard key={key} item={item} onPlay={handlePlay} />;
          })}
        </View>
      </View>
    </ScrollView>
  );
}

// ── Styles ────────────────────────────────────────────────
const GOLD = "#DFB50C";
const CLOUD = "#FAF9FB";

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: "#0D0013",
  },
  pageContent: {
    flexGrow: 1,
    paddingBottom: 80,
  },
  inner: {
    paddingHorizontal: 20,
    paddingTop: 20,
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

  // ── Greeting ─────────────────────────────────────────────
  greetRow: {
    marginBottom: 22,
  },
  greetTextWrap: {},
  greetEyebrow: {
    fontFamily: "LatoBold",
    fontSize: 10,
    letterSpacing: 2.5,
    color: "rgba(223,181,12,0.7)",
    marginBottom: 8,
  },
  greetTitle: {
    fontFamily: "GoboldBold",
    fontSize: 26,
    color: CLOUD,
    _web: { letterSpacing: "-0.3px" as any },
  },

  // ── Hero ─────────────────────────────────────────────────
  hero: {
    position: "relative",
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#130019",
    height: 380,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    _web: { cursor: "pointer" as any },
  },
  heroDesktop: {
    _web: { height: "min(56vh, 520px)" as any, minHeight: 420 as any },
  },
  heroImg: {
    ...StyleSheet.absoluteFillObject,
    width: "100%",
    height: "100%",
  },
  heroScrimBottom: {
    ...StyleSheet.absoluteFillObject,
    _web: { background: "linear-gradient(to top, rgba(13,0,19,0.96) 6%, rgba(13,0,19,0.55) 34%, transparent 62%)" as any },
  },
  heroScrimLeft: {
    ...StyleSheet.absoluteFillObject,
    _web: { background: "linear-gradient(to right, rgba(13,0,19,0.8) 0%, transparent 55%)" as any },
  },
  heroContent: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    padding: 24,
  },
  heroContentDesktop: {
    padding: 40,
    _web: { maxWidth: 640 as any },
  },
  heroEyebrow: {
    fontFamily: "LatoBold",
    fontSize: 10,
    letterSpacing: 3,
    color: GOLD,
    marginBottom: 12,
  },
  heroTitle: {
    fontFamily: "GoboldBold",
    fontSize: 30,
    color: CLOUD,
    lineHeight: 34,
  },
  heroTitleDesktop: {
    fontSize: 48,
    lineHeight: 50,
    _web: { letterSpacing: "-0.6px" as any },
  },
  heroMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 16,
  },
  heroPremium: {
    backgroundColor: "rgba(223,181,12,0.14)",
    borderWidth: 1,
    borderColor: "rgba(223,181,12,0.5)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 3,
  },
  heroPremiumText: {
    fontFamily: "LatoBold",
    fontSize: 9,
    letterSpacing: 1.2,
    color: GOLD,
  },
  heroMetaText: {
    fontFamily: "Lato",
    fontSize: 13,
    color: "rgba(250,249,251,0.75)",
  },
  heroMetaDot: {
    fontSize: 8,
    color: "rgba(250,249,251,0.4)",
  },
  heroButtons: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 24,
  },
  playPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: GOLD,
    paddingLeft: 6,
    paddingRight: 22,
    height: 52,
    borderRadius: 26,
    _web: { cursor: "pointer" as any },
  },
  playPillIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(13,0,19,0.14)",
    alignItems: "center",
    justifyContent: "center",
    _web: {
      animationName: "plsPulse" as any,
      animationDuration: "2.4s" as any,
      animationTimingFunction: "ease-in-out" as any,
      animationIterationCount: "infinite" as any,
    },
  },
  playPillIcon: {
    fontSize: 16,
    color: "#0D0013",
    marginLeft: 3,
  },
  playPillLabel: {
    fontFamily: "LatoBold",
    fontSize: 15,
    color: "#0D0013",
  },
  ghostBtn: {
    height: 52,
    paddingHorizontal: 24,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(250,249,251,0.28)",
    _web: { cursor: "pointer" as any },
  },
  ghostBtnLabel: {
    fontFamily: "LatoBold",
    fontSize: 14,
    color: CLOUD,
  },

  // ── Section header ───────────────────────────────────────
  sectionHeader: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    marginTop: 44,
    marginBottom: 22,
  },
  sectionTitle: {
    fontFamily: "GoboldBold",
    fontSize: 22,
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
    letterSpacing: 1,
    color: GOLD,
  },
  seeAllArrow: {
    fontSize: 13,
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
      gap: 22,
    },
  },

  // ── Card ─────────────────────────────────────────────────
  card: {
    backgroundColor: "#130019",
    borderRadius: 10,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    _web: {
      cursor: "pointer" as any,
      transition: "border-color 0.2s ease, transform 0.2s ease, background-color 0.2s ease" as any,
    },
  },
  cardHover: {
    backgroundColor: "#1A0026",
    borderColor: "rgba(223,181,12,0.5)",
    _web: { transform: "translateY(-4px)" as any },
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
    _web: { transition: "transform 0.35s ease" as any },
  },
  cardImageHover: {
    _web: { transform: "scale(1.05)" as any },
  },
  cardImageScrim: {
    ...StyleSheet.absoluteFillObject,
    _web: { background: "linear-gradient(to top, rgba(13,0,19,0.55), transparent 55%)" as any },
  },
  premiumBadge: {
    position: "absolute",
    top: 10,
    left: 10,
    backgroundColor: "rgba(13,0,19,0.85)",
    borderLeftWidth: 2,
    borderLeftColor: GOLD,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 2,
  },
  premiumBadgeText: {
    fontFamily: "LatoBold",
    fontSize: 8,
    color: GOLD,
    letterSpacing: 1,
  },
  durationPill: {
    position: "absolute",
    bottom: 10,
    right: 10,
    backgroundColor: "rgba(13,0,19,0.78)",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 3,
  },
  durationPillText: {
    fontFamily: "LatoBold",
    fontSize: 10,
    color: "rgba(250,249,251,0.85)",
  },
  cardPlay: {
    position: "absolute",
    bottom: 10,
    left: 10,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: GOLD,
    alignItems: "center",
    justifyContent: "center",
    opacity: 0,
    _web: { transition: "opacity 0.2s ease" as any },
  },
  cardPlayHover: {
    opacity: 1,
  },
  cardPlayIcon: {
    fontSize: 12,
    color: "#0D0013",
    marginLeft: 2,
  },
  cardBody: {
    padding: 14,
  },
  cardOverline: {
    fontFamily: "LatoBold",
    fontSize: 9,
    color: "rgba(223,181,12,0.7)",
    letterSpacing: 1.2,
    marginBottom: 6,
  },
  cardTitle: {
    fontFamily: "GoboldBold",
    fontSize: 15,
    color: CLOUD,
    lineHeight: 20,
  },
  cardMeta: {
    fontFamily: "Lato",
    fontSize: 11,
    color: "rgba(250,249,251,0.4)",
    marginTop: 8,
  },
});
