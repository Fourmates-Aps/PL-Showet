import { FixturesRound } from "@/types/Fixtures";

export const didRoundStart = (round: Pick<FixturesRound, "starts_at"> | null | undefined) => new Date(round?.starts_at ?? "").getTime() < Date.now();