import { FixturesRound } from "@/types/Fixtures";

export const didRoundEnd = (round: FixturesRound | null) => new Date(round?.ends_at ?? "").getTime() < Date.now();