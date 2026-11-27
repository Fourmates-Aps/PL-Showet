import { useCallback, useEffect, useState } from "react";
// eslint-disable-next-line no-restricted-imports -- mirrors the other settings screens, which style RN primitives directly.
import { ActivityIndicator, Alert, Pressable, ScrollView, Share, Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { IconExternalLink, IconRefresh, IconShare2 } from "@tabler/icons-react-native";
import { getMemberFeedUrl } from "@/services/podcast/getMemberFeedUrl";
import { openInPodcastApp, openInPodcastAppLabel } from "@/utils/podcastFeed";
import { useIsMember } from "@/utils/useUserProfile";

/**
 * The member's private podcast feed link.
 *
 * Native-only the way the rest of this folder does it: a `podcast-feed.web.tsx`
 * twin redirects to the settings hub, so the site gains no page while the route
 * still exists for expo-router. A lone `.native.tsx` would not — the typed-route
 * generator skips platform-suffixed files that have no base route, so
 * `router.push` to it does not typecheck.
 *
 * The link is a bearer credential — anyone holding it is served this member's
 * feed, premium included. That is unavoidable for a podcast feed, since podcast
 * apps fetch anonymously, so the honest design is to say so plainly and make
 * replacing it easy. "Forny" issues a new key and kills the old URL instantly,
 * which is the only remedy once a link has been shared.
 *
 * There is no Copy button because the app has no clipboard dependency and adding
 * one would force a native rebuild. The share sheet offers Copy on both
 * platforms, so it does the same job with nothing new to ship.
 */

const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.08)";

export default function PodcastFeed() {
  const isMember = useIsMember();
  const [url, setUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRotating, setIsRotating] = useState(false);

  const load = useCallback(async ({ rotate = false } = {}) => {
    const next = await getMemberFeedUrl({ rotate });
    setUrl(next);
    return next;
  }, []);

  useEffect(() => {
    if (!isMember) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;

    (async () => {
      await load();
      if (!cancelled) setIsLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [isMember, load]);

  const handleRotate = () => {
    Alert.alert(
      "Forny dit link?",
      "Dit nuværende link holder op med at virke med det samme. Du skal tilføje det nye link i din podcast-app for at lytte videre.",
      [
        { text: "Annuller", style: "cancel" },
        {
          text: "Forny",
          style: "destructive",
          onPress: async () => {
            setIsRotating(true);
            try {
              const next = await load({ rotate: true });
              if (!next) Alert.alert("Kunne ikke forny linket", "Prøv igen om lidt.");
            } finally {
              setIsRotating(false);
            }
          },
        },
      ],
    );
  };

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent} showsVerticalScrollIndicator={false}>
      <View style={styles.container}>
        <Text style={styles.h1}>Podcast-feed</Text>
        <Text style={styles.subtitle}>
          Lyt til alle afsnit — også dem for medlemmer — i din egen podcast-app. Linket herunder er personligt.
        </Text>

        {!isMember && (
          <View style={styles.group}>
            <Text style={styles.notice}>
              Dit personlige feed følger med et medlemskab. Som gratis bruger kan du stadig åbne de gratis afsnit i din podcast-app fra
              afspilleren.
            </Text>
          </View>
        )}

        {isMember && isLoading && (
          <View style={styles.group}>
            <ActivityIndicator color={GOLD} />
          </View>
        )}

        {isMember && !isLoading && !url && (
          <View style={styles.group}>
            <Text style={styles.notice}>Dit link kunne ikke hentes lige nu. Tjek din forbindelse og prøv igen.</Text>
          </View>
        )}

        {isMember && !isLoading && !!url && (
          <>
            <View style={styles.group}>
              <Text style={styles.linkLabel}>DIT PERSONLIGE LINK</Text>
              <Text style={styles.link} selectable>
                {url}
              </Text>
            </View>

            <Pressable style={[styles.button, styles.buttonPrimary]} onPress={() => openInPodcastApp(url)} accessibilityRole="link">
              <IconExternalLink size={17} color={DARK} />
              <Text style={[styles.buttonText, styles.buttonTextPrimary]}>{openInPodcastAppLabel}</Text>
            </Pressable>

            <Pressable style={styles.button} onPress={() => Share.share({ message: url, url })} accessibilityRole="button">
              <IconShare2 size={17} color={CLOUD} />
              <Text style={styles.buttonText}>Del eller kopier link</Text>
            </Pressable>

            <Text style={styles.warning}>
              Del kun linket med dig selv. Alle, der har det, kan lytte til medlemsafsnittene uden at logge ind. Har du delt det ved et uheld, så
              forny det herunder.
            </Text>

            <Pressable style={styles.button} onPress={handleRotate} disabled={isRotating} accessibilityRole="button">
              {isRotating ? <ActivityIndicator size="small" color={GRAY} /> : <IconRefresh size={17} color={GRAY} />}
              <Text style={[styles.buttonText, styles.buttonTextMuted]}>Forny link</Text>
            </Pressable>
          </>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: DARK },
  pageContent: { flexGrow: 1, paddingBottom: 80 },
  container: { paddingHorizontal: 20, paddingTop: 28 },
  h1: { fontFamily: "Anton", fontSize: 30, color: CLOUD, marginBottom: 8 },
  subtitle: { fontFamily: "Inter", fontSize: 14, color: GRAY, lineHeight: 22, marginBottom: 24, maxWidth: 520 },

  group: {
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
  },
  notice: { fontFamily: "Inter", fontSize: 13.5, color: GRAY, lineHeight: 21 },
  linkLabel: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 1.6, color: GRAY, marginBottom: 10 },
  link: { fontFamily: "Inter", fontSize: 12.5, color: CLOUD, lineHeight: 20 },

  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: "rgba(255,255,255,0.06)",
    paddingVertical: 15,
    marginBottom: 12,
  },
  buttonPrimary: { backgroundColor: GOLD, borderColor: GOLD },
  buttonText: { fontFamily: "InterSemiBold", fontSize: 14, color: CLOUD, letterSpacing: 0.3 },
  buttonTextPrimary: { color: DARK },
  buttonTextMuted: { color: GRAY },

  warning: { fontFamily: "Inter", fontSize: 12.5, color: GRAY, lineHeight: 20, marginTop: 4, marginBottom: 16 },
});
