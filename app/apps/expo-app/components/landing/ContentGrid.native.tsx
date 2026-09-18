import { useEffect, useState } from "react";
// eslint-disable-next-line no-restricted-imports -- mirrors the web ContentGrid, which styles RN primitives directly.
import { Pressable, Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Episode } from "@/types/Content";
import { ContentCard } from "@/components/landing/ContentCard";

/**
 * Native twin of `ContentGrid.tsx`.
 *
 * Same paging, same states, same card. The one change is the side gutter: the
 * web file adds 16px inside its centred column, and unistyles `_web` blocks are
 * not breakpoint-scoped, so that gutter applies on the phone too. Native has no
 * centred column to hang it on, so it is folded into the section padding —
 * without it the cards sit 16px closer to each screen edge than on the site.
 */

// Render a page of cards at a time: decoding every Mux thumbnail up front
// OOM-crashed iOS Safari on large libraries, and the same cost applies here.
const PAGE_SIZE = 12;

const SkeletonCell = () => (
  <View style={styles.skeletonCard}>
    <View style={styles.skeletonImg} />
    <View style={styles.skeletonBody}>
      <View style={[styles.skeletonBar, { width: "40%" }]} />
      <View style={[styles.skeletonBar, { width: "85%" }]} />
      <View style={[styles.skeletonBar, { width: "60%" }]} />
    </View>
  </View>
);

interface ContentGridSectionProps {
  items?: Episode[];
  isLoading: boolean;
  heading?: string;
  emptyText: string;
  onItemPress?: (item: Episode) => void;
}

/** Grid of content cards with loading + empty states. */
export const ContentGridSection = ({ items, isLoading, heading, emptyText, onItemPress }: ContentGridSectionProps) => {
  const [visible, setVisible] = useState(PAGE_SIZE);
  // Reset to the first page whenever the (memoized) items list changes upstream —
  // e.g. a filter/search/sort/category change.
  useEffect(() => setVisible(PAGE_SIZE), [items]);

  const total = items?.length ?? 0;

  return (
    <View style={styles.section}>
      <View style={styles.inner}>
        {!!heading && <Text style={styles.heading}>{heading}</Text>}

        {isLoading ? (
          <View style={styles.grid}>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <SkeletonCell key={`skeleton-${i}`} />
            ))}
          </View>
        ) : items && total > 0 ? (
          <>
            <View style={styles.grid}>
              {items.slice(0, visible).map((item) => (
                <ContentCard key={item.id} item={item} onPress={onItemPress} />
              ))}
            </View>
            {total > visible && (
              <View style={styles.loadMoreWrap}>
                <Pressable style={styles.loadMoreBtn} onPress={() => setVisible((v) => v + PAGE_SIZE)}>
                  <Text style={styles.loadMoreText}>Vis flere afsnit ({total - visible})</Text>
                </Pressable>
              </View>
            )}
          </>
        ) : (
          <Text style={styles.empty}>{emptyText}</Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    backgroundColor: "#0D0013",
    paddingVertical: 64,
    // 24 (the web section padding) + 16 (its inner column gutter).
    paddingHorizontal: 40,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.05)",
  },
  inner: {},
  heading: {
    fontFamily: "Anton",
    fontSize: 24,
    color: "#FAF9FB",
    letterSpacing: 0.3,
    marginBottom: 28,
  },
  grid: {
    gap: 16,
  },
  empty: {
    fontFamily: "Inter",
    fontSize: 15,
    color: "rgba(250,249,251,0.45)",
    textAlign: "center",
    paddingVertical: 40,
  },
  loadMoreWrap: { alignItems: "center", marginTop: 28 },
  loadMoreBtn: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#F2C94C",
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 22,
  },
  loadMoreText: { fontFamily: "InterSemiBold", fontSize: 13, color: "#F2C94C" },
  skeletonCard: {
    backgroundColor: "#1A0028",
    borderRadius: 6,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
  },
  skeletonImg: {
    width: "100%",
    aspectRatio: 16 / 10,
    backgroundColor: "rgba(255,255,255,0.05)",
  },
  skeletonBody: {
    padding: 16,
    gap: 10,
  },
  skeletonBar: {
    height: 12,
    borderRadius: 4,
    backgroundColor: "rgba(255,255,255,0.06)",
  },
});
