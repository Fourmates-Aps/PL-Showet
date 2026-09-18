import { useEffect, useRef } from "react";
// eslint-disable-next-line no-restricted-imports -- mirrors the web success screen, which styles RN primitives directly.
import { Image, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ConfettiMethods } from "react-native-fast-confetti";
import { StyleSheet } from "react-native-unistyles";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { IconCheck } from "@tabler/icons-react-native";
import { queryClient } from "@/api/client";
import { useUserProfile } from "@/api/profile";
import { Avatar } from "@/components/Avatar";
import { Confetti } from "@/components/confetti/Confetti";
import { MembersIcon } from "@/components/MembersIcon";
import { antonLineBox } from "@/utils/antonLineBox";
import { getClub } from "@/utils/getClub";
import { wait } from "@/utils/wait";

/**
 * Native twin of `member/success/index.web.tsx` — the celebration a new member
 * lands on straight after paying.
 *
 * The design is the site's: the crest badge, the haloed avatar, TILLYKKE!, the
 * perk list and the gold call to action.
 *
 * Two things stay as they were, and they are the reason the site's own file says
 * "native keeps its own success flow":
 *
 *   • The button continues to `/member/success/benefits`, the app's benefits
 *     video. The site has no such step and goes straight to the profile.
 *   • The profile query is invalidated once the confetti has run, so the new
 *     entitlement is on screen by the time you leave this page.
 */

const GOLD = "#D0AE55";
const CLOUD = "#FAF9FB";

/* Bundled rather than fetched from the site; the network copy failed to paint on iOS (see NavBar.native). */
const CREST = require("@/assets/images/pllogo.png");

const PERKS = [
  "Adgang til alt indhold – både på lyd & video",
  "Med i de ugentlige lodtrækninger om trøjer",
  "Alle fordele i Fixtures + rabat på fodboldrejser",
  "Digitalt medlemskort & skarpe barpriser til events",
];

/* linear-gradient(150deg, #1c0a26 0%, #12001a 55%, #0d0013 100%) */
const GROUND_COLORS: readonly [string, string, ...string[]] = ["#1c0a26", "#12001a", "#0d0013"];
const GROUND_LOCATIONS: readonly [number, number, ...number[]] = [0, 0.55, 1];

export default function Success() {
  const { data, isLoading } = useUserProfile();
  const insets = useSafeAreaInsets();
  const club = data?.fan_of ? getClub(data.fan_of) : null;
  const confettiRef = useRef<ConfettiMethods>(null);

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      await wait(350);
      if (cancelled) return;
      confettiRef.current?.resume?.();

      await wait(1200);
      if (cancelled) return;
      queryClient.invalidateQueries({ queryKey: ["profile", data?.id] });
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [data?.id]);

  /* The app's extra step: what membership gets you, in video. */
  const goNext = () => router.push("/member/success/benefits");

  if (isLoading) return <View style={styles.root} />;

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={GROUND_COLORS}
        locations={GROUND_LOCATIONS}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />
      <Confetti ref={confettiRef} />

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.inner}>
          <View style={styles.badge}>
            <Image source={CREST} style={styles.crest} resizeMode="contain" />
            <Text style={styles.badgeText}>PL KLUBBEN</Text>
          </View>

          {!!data && (
            <View style={styles.avatarWrap}>
              <View style={styles.avatarGlow} />
              <Avatar profile={data} size="xxxl" shouldDisplayMembersIcon={false} />
              <View style={styles.crown}>
                <MembersIcon size="l" />
              </View>
            </View>
          )}

          <Text style={styles.eyebrow}>VELKOMMEN OMBORD</Text>
          <Text style={styles.title}>TILLYKKE!</Text>
          <Text style={styles.subtitle}>
            {club ? `${club.name} har fået endnu et medlem — ` : "Du er nu medlem af PL Klubben — "}
            alt indhold og alle fordele er låst op.
          </Text>

          <View style={styles.perks}>
            {PERKS.map((p) => (
              <View key={p} style={styles.perkRow}>
                <View style={styles.perkCheck}>
                  <IconCheck size={13} color="#0D0013" strokeWidth={3} />
                </View>
                <Text style={styles.perkText}>{p}</Text>
              </View>
            ))}
          </View>

          <Pressable style={styles.cta} onPress={goNext} accessibilityRole="button">
            <Text style={styles.ctaText}>SE DINE FORDELE</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#0d0013",
  },
  scroll: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  inner: {
    width: "100%",
    maxWidth: 440,
    alignItems: "center",
  },

  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "rgba(208,174,85,0.12)",
    borderWidth: 1,
    borderColor: "rgba(208,174,85,0.28)",
    borderRadius: 999,
    paddingVertical: 7,
    paddingHorizontal: 14,
    marginBottom: 28,
  },
  crest: { width: 22, height: 22 },
  badgeText: { fontFamily: "InterBold", fontSize: 12, letterSpacing: 2, color: GOLD },

  avatarWrap: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 26,
  },
  /* The web blurs this by 26px; without a filter, a wider and fainter circle
     reads as the same halo. */
  avatarGlow: {
    position: "absolute",
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: "rgba(208,174,85,0.12)",
  },
  crown: {
    position: "absolute",
    top: -6,
    right: -6,
  },

  eyebrow: {
    fontFamily: "InterBold",
    fontSize: 11,
    letterSpacing: 2,
    color: GOLD,
    marginBottom: 8,
  },
  title: {
    fontFamily: "Anton",
    fontSize: 46,
    lineHeight: 50,
    ...antonLineBox(46, 50),
    letterSpacing: 0.5,
    color: CLOUD,
    textTransform: "uppercase",
    textAlign: "center",
  },
  subtitle: {
    fontFamily: "Inter",
    fontSize: 15.5,
    lineHeight: 24,
    color: "rgba(250,249,251,0.65)",
    textAlign: "center",
    maxWidth: 400,
    marginTop: 12,
    marginBottom: 30,
  },

  perks: {
    alignSelf: "stretch",
    gap: 14,
    marginBottom: 34,
  },
  perkRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  perkCheck: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: GOLD,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  perkText: { fontFamily: "Inter", fontSize: 14.5, color: CLOUD, flex: 1 },

  cta: {
    alignSelf: "stretch",
    backgroundColor: GOLD,
    borderRadius: 3,
    paddingVertical: 16,
    alignItems: "center",
  },
  ctaText: { fontFamily: "InterBold", fontSize: 13, letterSpacing: 1, color: "#0D0013" },
});
