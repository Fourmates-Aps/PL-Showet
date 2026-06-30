import { TimelineContent } from "@/types/Content";

export const keyExtractor = (item: TimelineContent) => {
  const prefix = "data" in item ? "collection" : "type" in item ? item.type : "promotion";
  const suffix = "data" in item ? item.data.id : item.id;
  return `${prefix}-${suffix}`;
};
