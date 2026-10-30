// eslint-disable-next-line no-restricted-imports -- web settings page uses RN primitives directly.
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { useLocalSearchParams } from "expo-router";
import { useEffect } from "react";
import { IconBrandSpotify, IconCheck } from "@tabler/icons-react-native";
import { useSpotifyLink, useStartSpotifyLink } from "@/api/spotify";
import { showToast } from "@/components/Toast";
import { SettingsPageHeader } from "@/components/settings/SettingsPageHeader";

const PANEL = "#1C1625";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.08)";
const SPOTIFY_GREEN = "#1DB954";

// Messages for the ?spotify=<status> the callback appends when it returns here.
const RETURN: Record<string, { text: string; status: "success" | "info" | "error" }> = {
  linked: { text: "Din Spotify-konto er nu forbundet.", status: "success" },
  pending: { text: "Spotify-integrationen er endnu ikke aktiv. Vi giver dig besked, når du kan lytte i Spotify.", status: "info" },
  denied: { text: "Du afbrød forbindelsen til Spotify.", status: "error" },
  error: { text: "Noget gik galt. Prøv igen, eller skriv til info@plshowet.dk.", status: "error" },
};

export default function SpotifyLinkWeb() {
  const { data: linked, isLoading, refetch } = useSpotifyLink();
  const start = useStartSpotifyLink();
  const params = useLocalSearchParams<{ spotify?: string }>();

  // Surface the outcome when Spotify has redirected the browser back here.
  useEffect(() => {
    if (!params.spotify) return;
    const r = RETURN[params.spotify];
    if (r) showToast(r);
    refetch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.spotify]);

  const connect = async () => {
    try {
      const { authorizeUrl, reason } = await start.mutateAsync();
      if (authorizeUrl) {
        window.location.href = authorizeUrl;
        return;
      }
      showToast({
        text: reason === "not_configured" ? "Spotify-integrationen er endnu ikke aktiv." : "Kunne ikke starte Spotify-forbindelsen.",
        status: "info",
      });
    } catch {
      showToast({ text: "Kunne ikke starte Spotify-forbindelsen. Prøv igen senere.", status: "error" });
    }
  };

  return (
    <View style={styles.page}>
      <View style={styles.inner}>
        <SettingsPageHeader title="Spotify" subtitle="Forbind din Spotify-konto og lyt til premium Forecasts direkte i Spotify." />

        <View style={styles.card}>
          <View style={styles.cardTop}>
            <View style={styles.crest}>
              <IconBrandSpotify size={24} color={SPOTIFY_GREEN} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>Spotify</Text>
              {isLoading ? (
                <Text style={styles.cardSub}>Henter status…</Text>
              ) : linked ? (
                <View style={styles.linkedPill}>
                  <IconCheck size={12} color={SPOTIFY_GREEN} strokeWidth={3} />
                  <Text style={styles.linkedText}>Forbundet</Text>
                </View>
              ) : (
                <Text style={styles.cardSub}>Ikke forbundet endnu</Text>
              )}
            </View>
          </View>

          <Text style={styles.body}>
            Som medlem kan du lytte til dine premium Forecasts i Spotify. Forbind din konto én gang — din adgang følger dit
            medlemskab automatisk.
          </Text>

          {!linked && (
            <Pressable style={styles.connectBtn} onPress={connect} disabled={start.isPending} accessibilityRole="button">
              {start.isPending ? (
                <ActivityIndicator size="small" color="#0E0A16" />
              ) : (
                <>
                  <IconBrandSpotify size={18} color="#0E0A16" />
                  <Text style={styles.connectText}>Forbind Spotify</Text>
                </>
              )}
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { width: "100%" },
  inner: { width: "100%", maxWidth: 560, _web: { marginHorizontal: "auto" as any } },

  card: { backgroundColor: PANEL, borderWidth: 1, borderColor: BORDER, borderRadius: 18, padding: 22 },
  cardTop: { flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 16 },
  crest: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: "rgba(29,185,84,0.12)",
    borderWidth: 1,
    borderColor: "rgba(29,185,84,0.3)",
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: { fontFamily: "Anton", fontSize: 19, color: CLOUD },
  cardSub: { fontFamily: "Inter", fontSize: 13, color: GRAY, marginTop: 2 },
  linkedPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    alignSelf: "flex-start",
    marginTop: 4,
    backgroundColor: "rgba(29,185,84,0.12)",
    borderRadius: 999,
    paddingVertical: 3,
    paddingHorizontal: 9,
  },
  linkedText: { fontFamily: "InterSemiBold", fontSize: 11, color: SPOTIFY_GREEN, letterSpacing: 0.3 },

  body: { fontFamily: "Inter", fontSize: 13.5, lineHeight: 21, color: GRAY, marginBottom: 18 },

  connectBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    backgroundColor: SPOTIFY_GREEN,
    borderRadius: 999,
    paddingVertical: 14,
    _web: { cursor: "pointer" as any, transitionProperty: "opacity" as any, transitionDuration: "150ms" as any },
  },
  connectText: { fontFamily: "InterSemiBold", fontSize: 14.5, color: "#0E0A16", letterSpacing: 0.3 },
});
