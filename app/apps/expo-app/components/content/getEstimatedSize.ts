import { card } from "@/theme/dimension/card";
import { lineHeight } from "@/theme/font/lineHeight";
import { variantFontSizes } from "@/theme/font/size";
import { spacing } from "@/theme/spacing";
import { aspectRatio } from "@/theme/dimension/aspectRatio";
import { TimelineContent } from "@/types/Content";

export const getEstimatedSize = (_index: number, item: TimelineContent) => {
  const h3size = variantFontSizes.h3 * lineHeight.heading + spacing.typography.h3marginBottom;

  /* Video */
  if (!("data" in item)) {
    return card.large / aspectRatio.episodeCard;
  }

  /* Highlights */
  if (item.data.name === "Højdepunkter") {
    return (card.small - spacing.section.paddingHorizontal) / aspectRatio.episodeCard + h3size;
  }

  /* Featured Collection */
  if (item.data.featured) {
    return 800;
  }

  /* Normal collection */
  if (!item.data.featured) {
    return (card.large - spacing.section.paddingHorizontal) / aspectRatio.episodeCard + h3size;
  }

  return 200;
};
