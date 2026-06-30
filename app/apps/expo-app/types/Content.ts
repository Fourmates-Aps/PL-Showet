import { PublicCollectionsRow, PublicContentRow, PublicPromotionsRow } from "auth/supabase/database.schemas.d";

export type Collection = {
  data: PublicCollectionsRow;
  episodes: PublicContentRow[];
};

export type Promotion = PublicPromotionsRow;
export type Highlight = PublicContentRow;
export type Episode = PublicContentRow;

export type TimelineContent = Episode | Collection | Promotion;
export type TimelineContentResponse = TimelineContent[];