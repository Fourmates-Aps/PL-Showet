import { SportmonksMatch, SportmonksMatchesApiResponseSchema } from "../_types/sportmonks.types.ts";
import { handleError } from "./handleError.ts";

export const parseMatches = (json: unknown): SportmonksMatch[] => {
  const { error, data: matches } = SportmonksMatchesApiResponseSchema.safeParse(json);

  if (error) {
    handleError("Parsing matches", error.message);
  }

  return matches.data;
};
