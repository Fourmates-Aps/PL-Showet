import * as dimension from "./core";
import * as spacing from "../spacing/section";
import { avatar } from "./avatar";

export const fixtures = {
  height: 50,
  marginBottom: dimension.core[150],
  paddingHorizontal: spacing.section.paddingHorizontal,
  guessWidth: dimension.core[200],
  statusSize: dimension.core[100],
  scoreWidth: 50,
  infoWidth: 28,
  leaderboardRankColumnWidth: dimension.core[300],
  leaderboardPointsColumnWidth: dimension.core[400],
  leaderboardRowHeight: avatar.l,
  leaderboardRowMarginVertical: dimension.core["50"],
} as const;
