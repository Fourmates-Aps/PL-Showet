// eslint-disable-next-line no-restricted-imports -- mirrors the web PodcastSection, which styles RN primitives directly.
import { Pressable, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { router } from "expo-router";
import { IconArrowRight } from "@tabler/icons-react-native";
import { usePublicLatestContent } from "@/api/content";
import { useScrollFade } from "@/components/landing/useScrollFade";
import { ContentCard } from "@/components/landing/ContentCard";

/**
 * Native twin of `PodcastSection.tsx` (see `NavBar.native.tsx`).
 *
 * Layout, type and spacing are identical — the web file's base styles are
 * already the mobile ones, with CSS grid layered on top for wide screens, and
 * `ContentCard` needs no adaptation at all.
 *
 * Both "Se alle podcasts" buttons open `/oplev-podcasts`, the same route the site
 * uses — it now has a native screen of its own.
 */

const GOLD = "#D0AE55";

/* How many cards the strip shows. Four fills a desktop row and stacks on mobile. */
const LIMIT = 4;

export const PodcastSection = () => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  /* Real published content, newest first — getPublicContent orders by created_at
     descending, so "latest added" is exactly what arrives. */
  const { data: episodes, isLoading } = usePublicLatestContent(LIMIT);

  const headerRef = useScrollFade({ y: 24 });
  const gridRef = useScrollFade({ y: 36, delay: 0.1 });

  return (
    <View style={styles.container}>
      <View style={styles.inner}>
        <View ref={headerRef} style={styles.header}>
          <Text style={[styles.sectionTitle, isDesktop && styles.sectionTitleDesktop]}>NYESTE PODCASTS</Text>
          <Pressable onPress={() => router.push("/oplev-podcasts")} style={styles.seeAllRow}>
            <Text style={styles.seeAll}>SE ALLE PODCASTS</Text>
            <IconArrowRight size={13} color="rgba(250,249,251,0.45)" />
          </Pressable>
        </View>

        <View ref={gridRef} style={styles.grid}>
          {isLoading
            ? /* Skeletons hold the strip open so the rest of the page does not
                 jump upward while the request is in flight. */
              Array.from({ length: LIMIT }, (_, i) => <View key={i} style={styles.skeleton} />)
            : /* Without an `onPress`, the shared `ContentCard` falls back to
                 `router.push("/auth")` — tapping an episode sent a signed-out
                 visitor to the login screen. Open it on the public podcasts
                 page instead, which is where the player lives. `ContentCard`
                 itself is shared with the site, so the handler belongs here. */
              episodes?.map((episode) => (
                <ContentCard
                  key={episode.id}
                  item={episode}
                  onPress={(e) => router.push({ pathname: "/player/[id]", params: { id: String(e.id) } })}
                />
              ))}
        </View>

        <Pressable style={styles.seeAllBtn} onPress={() => router.push("/oplev-podcasts")}>
          <Text style={styles.seeAllBtnText}>Se alle podcasts</Text>
          <IconArrowRight size={15} color="#0D0013" />
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#130019",
    paddingVertical: 80,
    paddingHorizontal: 24,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.05)",
  },
  inner: {
    /* The web file adds this gutter inside its centred column, and unistyles
       `_web` blocks are not breakpoint-scoped — so it applies at phone width too.
       Native has no centred column, so the gutter has to be stated explicitly or
       the content sits closer to the screen edge than it does on the site. */
    paddingHorizontal: 16,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 32,
  },
  sectionTitle: {
    fontFamily: "Anton",
    fontSize: 24,
    color: "#FAF9FB",
    letterSpacing: 0.3,
  },
  sectionTitleDesktop: {
    fontSize: 32,
  },
  seeAllRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  seeAll: {
    fontFamily: "InterSemiBold",
    fontSize: 11,
    color: "rgba(250,249,251,0.45)",
    letterSpacing: 0.8,
  },
  seeAllBtn: {
    alignSelf: "center",
    marginTop: 40,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: GOLD,
    borderRadius: 3,
    paddingVertical: 14,
    paddingHorizontal: 28,
  },
  seeAllBtnText: {
    fontFamily: "InterSemiBold",
    fontSize: 13,
    color: "#0D0013",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  skeleton: {
    aspectRatio: 3 / 4,
    borderRadius: 6,
    backgroundColor: "rgba(255,255,255,0.05)",
  },
  grid: {
    flexDirection: "column",
    gap: 16,
  },
});
