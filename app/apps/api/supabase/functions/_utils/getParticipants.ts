import { SportmonksMatchParticipants } from "../_types/sportmonks.types.ts";

export const getParticipants = (participants: SportmonksMatchParticipants[]) => {
  const home = participants.find((participant) => participant.meta.location === "home")?.short_code ?? null;
  const away = participants.find((participant) => participant.meta.location === "away")?.short_code ?? null;

  return { home, away };
}