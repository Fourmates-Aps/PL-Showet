// Player of the Week runs on a fixed Danish schedule: the vote is open all of
// Monday, Copenhagen time (00:00 Monday → 00:00 Tuesday), every week.

const TZ = "Europe/Copenhagen";

const parts = (d: Date) => {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: TZ,
      weekday: "short",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }).formatToParts(d).map((x) => [x.type, x.value]),
  );
  return { weekday: p.weekday, y: +p.year, m: +p.month, d: +p.day, h: +p.hour, min: +p.minute, s: +p.second };
};

/** Copenhagen's UTC offset (ms) at instant `d`. */
const offsetAt = (d: Date) => {
  const p = parts(d);
  return Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s) - Math.floor(d.getTime() / 1000) * 1000;
};

/** True when it is Monday in Copenhagen. */
export const isVoteDay = (now: Date) => parts(now).weekday === "Mon";

/** The next Copenhagen midnight after `now` (on a Monday: Tuesday 00:00). */
export const nextCopenhagenMidnight = (now: Date): Date => {
  const p = parts(now);
  const wallMidnight = Date.UTC(p.y, p.m - 1, p.d + 1); // tomorrow 00:00 as if UTC
  const guess = wallMidnight - offsetAt(new Date(wallMidnight));
  return new Date(wallMidnight - offsetAt(new Date(guess)));
};

type RoundForVote = {
  id: string;
  number: number;
  player_vote_closes_at: string | null;
  fixtures_matches: { starts_at: string }[];
};

/**
 * The round to open today, or null. Only the latest round that has kicked off
 * counts (the weekend's round); if it was already voted on, nothing opens —
 * older unvoted rounds (midweek double rounds) are skipped on purpose.
 */
export const pickRoundToOpen = (rounds: RoundForVote[], now: Date): RoundForVote | null => {
  const started = rounds
    .filter((r) => r.fixtures_matches.length > 0 &&
      Math.min(...r.fixtures_matches.map((m) => new Date(m.starts_at).getTime())) <= now.getTime())
    .sort((a, b) => b.number - a.number);
  const latest = started[0];
  return latest && latest.player_vote_closes_at == null ? latest : null;
};
