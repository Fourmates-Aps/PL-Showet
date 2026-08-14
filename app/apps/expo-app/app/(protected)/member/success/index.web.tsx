import { useUserProfile } from "@/api/profile";
import { Avatar } from "@/components/Avatar";
import { Confetti } from "@/components/confetti/Confetti";
import { MembersIcon } from "@/components/MembersIcon";
import { clubs } from "@/types/club";
import { IconCheck } from "@tabler/icons-react-native";
import { router } from "expo-router";
import { useEffect, useRef } from "react";
// eslint-disable-next-line no-restricted-imports -- web-only branded page uses RN primitives + Text directly, like the auth/landing screens.
import { Image, Pressable, Text, View } from "react-native";
import { ConfettiMethods } from "react-native-fast-confetti";
import { StyleSheet } from "react-native-unistyles";

const CREST = "/images/pllogo.png";

const PERKS = [
  "Adgang til alt indhold – både på lyd & video",
  "Med i de ugentlige lodtrækninger om trøjer",
  "Alle fordele i Fixtures + rabat på fodboldrejser",
  "Digitalt medlemskort & skarpe barpriser til events",
];

/**
 * Web-only membership success screen — the branded celebration a new member sees
 * right after checkout. Matches the platform's dark, gold-accented clubhouse look
 * (same gradient/gold/Anton language as the auth + landing pages) instead of the
 * plain app modal. Native keeps its own success + benefits-video flow.
 */
export default function SuccessWeb() {
  const { data, isLoading } = useUserProfile();
  const club = data?.fan_of && data.fan_of in clubs ? clubs[data.fan_of] : null;
  const confettiRef = useRef<ConfettiMethods>(null);

  useEffect(() => {
    const t = setTimeout(() => confettiRef.current?.resume?.(), 350);
    return () => clearTimeout(t);
  }, []);

  const goProfile = () => router.replace(`/profile/${data?.id}` as any);

  if (isLoading) return <View style={styles.root} />;

  return (
    <View style={styles.root}>
      <Confetti ref={confettiRef} />

      <View style={styles.inner}>
        <View style={styles.badge}>
          <Image source={{ uri: CREST }} style={styles.crest} resizeMode="contain" />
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

        <Pressable style={styles.cta} onPress={goProfile} accessibilityRole="button">
          <Text style={styles.ctaText}>GÅ TIL KLUBHUSET</Text>
        </Pressable>
      </View>
    </View>
  );
}

const GOLD = "#D0AE55";
const CLOUD = "#FAF9FB";

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    _web: {
      minHeight: "100vh" as unknown as number,
      background: "linear-gradient(150deg, #1c0a26 0%, #12001a 55%, #0d0013 100%)" as unknown as undefined,
      overflowY: "auto" as unknown as undefined,
      boxSizing: "border-box" as unknown as undefined,
    },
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
  avatarGlow: {
    position: "absolute",
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: "rgba(208,174,85,0.25)",
    _web: { filter: "blur(26px)" as unknown as undefined },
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
    _web: { cursor: "pointer" as unknown as undefined },
  },
  ctaText: { fontFamily: "InterBold", fontSize: 13, letterSpacing: 1, color: "#0D0013" },
});
