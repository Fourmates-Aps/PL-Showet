import { FeaturedCollection } from "@/components/collections/FeaturedCollection";
import { ContentCarousel } from "@/components/content/ContentCarousel";
import { ContentCard } from "./ContentCard";
import { spacing } from "@/theme/spacing";
import { card } from "@/theme/dimension/card";
import { Promo } from "../promo/Promo";
import { TimelineContent } from "@/types/Content";

/* Remember to update getEstimatedSize too! */

export const renderContent = ({ item, index }: { item: TimelineContent; index: number }) => {
  const priority = index <= 1 ? "high" : "normal";

  if ("show_to_non_members" in item) {
    return <Promo data={item} priority={priority} />;
  }

  if (!("data" in item)) {
    return <ContentCard data={item} size="large" style={{ marginLeft: spacing.page.horizontal, width: card.large }} priority={priority} />;
  }

  if (item.data.name === "Højdepunkter") {
    return <ContentCarousel title="Highlights" episodes={item.episodes} size="small" index={index} />;
  }

  if (item.data.featured) {
    return <FeaturedCollection data={item.data} episodes={item.episodes} priority={priority} />;
  }

  if (!item.data.featured) {
    return <ContentCarousel size="large" title={item.data.name ?? "Episoder"} episodes={item.episodes} index={index} />;
  }

  return null;
};
