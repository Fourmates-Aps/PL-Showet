import { SportmonksMatchScore } from "../_types/sportmonks.types.ts";

export const getScores = (scores: SportmonksMatchScore[]) => {
  const home_score = scores.find(({ description, score }) => description === "CURRENT" && score.participant === "home")?.score.goals ?? 0;
  const away_score = scores.find(({ description, score }) => description === "CURRENT" && score.participant === "away")?.score.goals ?? 0;

  return { home_score, away_score };
}