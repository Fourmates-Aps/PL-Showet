import { useEffect } from "react";
import { Image, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Defs, Path, Text as SvgText, TextPath } from "react-native-svg";
import QRCode from "react-native-qrcode-svg";
import { StyleSheet } from "react-native-unistyles";
import { Text } from "@/components/text/Text";
import { useClubBackgrounds } from "@/api/clubBackgrounds";
import { getClub } from "@/utils/getClub";
import { antonLineBox } from "@/utils/antonLineBox";
import { Profile } from "@/types/Profile";

/* Digital PL Klubben membership card — "MEDLEMSKORT" title, a spinning gold seal
   around the member photo, name + member number, a club-coloured FAVORITHOLD pill
   and a gold foil strip, over a team-tinted background (or an admin-set image).

   Native twin of `MembershipCard.tsx`, which the website also renders — kept
   separate so this fix cannot reach the site. The only difference is the Anton
   line boxes (marked below): three explicit `lineHeight`s, plus `antonLineBox` on
   every Anton style so iOS draws them at the same height Android does.

   Why they are needed: the themed `Text` merges a base style underneath ours that
   sets `lineHeight: size[4] × 1.25` — 20pt — and these styles only override
   `fontSize`. So "MEDLEMSKORT" was drawn at 24pt inside a 20pt line box. A browser
   lets that overflow visibly; iOS clips glyphs to the view, which sliced the top
   off the title and flattened the round letters in the name and member number.
   The FAVORITHOLD pill (16pt in the same 20pt box) was never affected, which is
   what pinned the cause down. ~1.3× fontSize clears Anton's ink with margin. */
const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const CLOUD = "#FAF9FB";

const STRIP_GRADIENT = ["#B8930A", GOLD, "#B8930A"] as const;

const SPIN_MS = 12000;

const BADGE = 176;
const PHOTO = 128;
const BADGE_CENTER = BADGE / 2;
const TEXT_RADIUS = 76;
const TEXT_CIRCUMFERENCE = Math.round(2 * Math.PI * TEXT_RADIUS);
const RING_PATH = `M ${BADGE_CENTER - TEXT_RADIUS},${BADGE_CENTER} a ${TEXT_RADIUS},${TEXT_RADIUS} 0 1,1 ${TEXT_RADIUS * 2},0 a ${TEXT_RADIUS},${TEXT_RADIUS} 0 1,1 ${-TEXT_RADIUS * 2},0`;
const RING_LABEL = "MEDLEM AF PL KLUBBEN · ".repeat(3);

const initialsOf = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

const memberNumberFor = (id?: string | null) => {
  if (!id) return "#PLS-00000";
  const n = parseInt(id.replace(/-/g, "").slice(-5), 16) % 100000;
  return `#PLS-${String(n).padStart(5, "0")}`;
};

interface MembershipCardProps {
  profile: Profile;
  /** Admin-set background image URL. Falls back to a team-tinted gradient. */
  backgroundImage?: string | null;
  /** Hide the scannable QR (e.g. the card embedded on the home feed). Default true. */
  showQr?: boolean;
}

export const MembershipCard = ({ profile, backgroundImage, showQr = true }: MembershipCardProps) => {
  const name = profile.full_name || profile.public_name || "Medlem";
  const memberNumber = memberNumberFor(profile.id);
  const fanClub = profile.fan_of ? getClub(profile.fan_of) : null;

  const { data: backgrounds } = useClubBackgrounds();
  const bgImage = backgroundImage ?? (profile.fan_of ? backgrounds?.[profile.fan_of] : null) ?? null;

  const bgGradient = (fanClub?.colors.background ?? ["#2D0539", "#1A0028"]) as [string, string, ...string[]];
  const pillColor = fanClub ? (fanClub.colors.background[0] as string) : "#3A3A44";
  const pillFg = fanClub?.colors.foreground ?? CLOUD;
  const clubLabel = profile.fan_of ?? "INTET";

  const spin = useSharedValue(0);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion) return;
    spin.value = withRepeat(withTiming(360, { duration: SPIN_MS, easing: Easing.linear }), -1, false);
  }, [reducedMotion, spin]);

  const spinStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value}deg` }] }));

  return (
    <View style={[styles.card, !showQr && styles.cardNoQr]}>
      {/* Background — admin image or team-tinted gradient, dimmed via opacity */}
      {bgImage ? (
        <Image source={{ uri: bgImage }} style={[StyleSheet.absoluteFillObject]} resizeMode="cover" />
      ) : (
        <LinearGradient colors={bgGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFillObject]} />
      )}
      {/* Dark scrim for legibility */}
      <LinearGradient
        colors={["rgba(14,10,22,0.72)", "rgba(14,10,22,0.86)", "rgba(14,10,22,0.94)"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />

      <View style={styles.content}>
        <Text style={styles.title}>MEDLEMSKORT</Text>

        {/* Seal + photo */}
        <View style={styles.sealBlock}>
          <Animated.View style={[styles.badge, spinStyle]} pointerEvents="none">
            <Svg width={BADGE} height={BADGE}>
              <Defs>
                <Path id="membership-ring" d={RING_PATH} />
              </Defs>
              <SvgText fill={GOLD} fontSize={10.5} fontFamily="InterBold" textLength={TEXT_CIRCUMFERENCE} lengthAdjust="spacing">
                <TextPath href="#membership-ring" startOffset="0">
                  {RING_LABEL}
                </TextPath>
              </SvgText>
            </Svg>
          </Animated.View>
          {profile.avatar_url ? (
            <Image source={{ uri: profile.avatar_url }} style={styles.photo} resizeMode="cover" />
          ) : (
            <View style={[styles.photo, styles.photoFallback]}>
              <Text style={styles.initials}>{initialsOf(name)}</Text>
            </View>
          )}
        </View>

        {/* Name + member number */}
        <View style={styles.detailsRow}>
          <View style={styles.detailCol}>
            <Text style={styles.detailLabel}>NAVN</Text>
            <Text style={styles.detailValue} numberOfLines={1}>
              {name.toUpperCase()}
            </Text>
          </View>
          <View style={[styles.detailCol, styles.detailColRight]}>
            <Text style={[styles.detailLabel, styles.detailAlignRight]}>MEDLEMSNUMMER</Text>
            <Text style={[styles.detailValue, styles.detailAlignRight]} numberOfLines={1}>
              {memberNumber}
            </Text>
          </View>
        </View>

        {/* Favourite team */}
        <View style={styles.favWrap}>
          <Text style={styles.favLabel}>FAVORITHOLD</Text>
          <View style={[styles.favPill, { backgroundColor: pillColor }]}>
            <Text style={[styles.favPillText, { color: pillFg }]}>{clubLabel}</Text>
          </View>
        </View>

        {/* Scannable member QR */}
        {showQr && (
          <View style={styles.qrWrap}>
            <View style={styles.qrTile}>
              <QRCode value={profile.id} size={72} color={DARK} backgroundColor="#FFFFFF" />
            </View>
          </View>
        )}
      </View>

      {/* Gold foil strip */}
      <View style={styles.strip}>
        <LinearGradient colors={STRIP_GRADIENT} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFillObject} />
        <Text style={styles.stripText}>MEDLEM AF PL KLUBBEN</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    position: "relative",
    width: "100%",
    maxWidth: 380,
    aspectRatio: 380 / 560,
    alignSelf: "center",
    borderRadius: 18,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(242,201,76,0.3)",
    backgroundColor: DARK,
    boxShadow: "0 24px 60px rgba(0,0,0,0.6)",
  },
  // No-QR variant (embedded on the home feed): trim the wasted height the QR
  // block used to occupy so the card doesn't leave a gap above the gold strip.
  cardNoQr: {
    aspectRatio: 380 / 468,
  },
  // Dim the background (admin image / team gradient) so it reads as a subtle
  // backdrop under the card content; the dark scrim above adds the rest.
  content: {
    flex: 1,
    paddingTop: 20,
    paddingHorizontal: 22,
    paddingBottom: 40,
    justifyContent: "space-between",
    zIndex: 2,
  },
  // lineHeight: see file header — overrides the themed Text's 20pt default.
  title: { fontFamily: "Anton", fontSize: 24, lineHeight: 31, ...antonLineBox(24, 31), letterSpacing: 2, color: CLOUD, textAlign: "center" },
  qrWrap: { alignItems: "center", marginTop: 12 },
  qrTile: {
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    padding: 7,
    borderWidth: 2,
    borderColor: "#B8930A",
  },

  // Seal + photo
  sealBlock: { flex: 1, minHeight: BADGE + 6, alignItems: "center", justifyContent: "center", marginVertical: 8 },
  badge: { position: "absolute", width: BADGE, height: BADGE },
  photo: {
    width: PHOTO,
    height: PHOTO,
    borderRadius: PHOTO / 2,
    borderWidth: 3,
    borderColor: GOLD,
    backgroundColor: PANEL,
  },
  photoFallback: { alignItems: "center", justifyContent: "center" },
  // Shown only without a photo; at 46pt the 20pt default would clip it hardest.
  initials: { fontFamily: "Anton", fontSize: 46, lineHeight: 60, ...antonLineBox(46, 60), color: CLOUD },

  // Details
  detailsRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 14, marginBottom: 16 },
  detailCol: { flex: 1, minWidth: 0 },
  detailColRight: { alignItems: "flex-end" },
  detailAlignRight: { textAlign: "right" },
  detailLabel: { fontFamily: "InterSemiBold", fontSize: 8.5, letterSpacing: 1.2, color: "rgba(250,249,251,0.55)", marginBottom: 5 },
  // lineHeight: see file header.
  detailValue: { fontFamily: "Anton", fontSize: 19, lineHeight: 25, ...antonLineBox(19, 25), color: CLOUD, letterSpacing: 0.3 },

  // Favourite team
  favWrap: { alignItems: "center", gap: 7 },
  favLabel: { fontFamily: "InterSemiBold", fontSize: 8.5, letterSpacing: 1.5, color: "rgba(250,249,251,0.55)" },
  favPill: { borderRadius: 8, paddingVertical: 8, paddingHorizontal: 24, minWidth: 84, alignItems: "center" },
  // 20 = the themed Text's injected line height (see file header); set here so iOS centres it like Android.
  favPillText: { fontFamily: "Anton", fontSize: 16, ...antonLineBox(16, 20), letterSpacing: 1 },

  // Gold strip
  strip: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 26,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 3,
  },
  stripText: { fontFamily: "Anton", fontSize: 11, letterSpacing: 1.2, color: "rgba(14,10,22,0.82)" },
});
