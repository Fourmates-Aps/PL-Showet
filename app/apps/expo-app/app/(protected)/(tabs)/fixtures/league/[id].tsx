import { useEffect, useMemo, useReducer, useState } from "react";
// eslint-disable-next-line no-restricted-imports -- mirrors the web league screen, which styles RN primitives directly.
import { Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { router } from "expo-router";
import {
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconCheck,
  IconEye,
  IconEyeOff,
  IconLogout,
  IconCrown,
  IconSkull,
  IconTrophy,
  IconTrash,
  IconUserMinus,
} from "@tabler/icons-react-native";
import {
  useDeleteFixturesLeague,
  useFixturesLeagueRound,
  useFixturesLeagues,
  useFixturesRounds,
  useFixturesSeasons,
  useLeaveFixturesLeague,
  useRemoveFixturesLeagueMember,
} from "@/api/fixtures";
import { useUserProfileId } from "@/api/profile";
import { Avatar } from "@/components/Avatar";
import { showToast } from "@/components/Toast";
import { getClub } from "@/utils/getClub";
import { FixturesLeagueMember } from "@/types/Fixtures";
import { useExtractedLocalSearchParams } from "@/utils/useRouteId";
import { wait } from "@/utils/wait";

/**
 * Native twin of `fixtures/league/[id].web.tsx` — one friend league.
 *
 * Same table, same host controls (remove a member, delete the league), same
 * leave flow, same season and round selectors. Two structural changes, both
 * because `position: fixed` has no native equivalent:
 *
 *   • The confirm dialogs and the season menu's dismiss layer are rendered as
 *     siblings of the ScrollView inside a full-screen root view, not inside it.
 *     Absolute positioning inside a ScrollView is measured against the content,
 *     so a dialog would otherwise appear wherever the page happened to be
 *     scrolled to.
 *   • They come last in the tree, because Android orders overlapping siblings
 *     by draw order rather than by `zIndex` alone.
 *
 * The screen this replaces had a leave-league confirmation that nothing could
 * open — its trigger lived in a navigation header that had already been
 * removed. Here it is reachable again, from the same menu the site uses.
 */

const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GOLD_SOFT = "rgba(242,201,76,0.12)";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.08)";
const RED = "#F87171";

type LeagueView = "overall" | "round";

const clubName = (fanOf?: string | null) => (fanOf ? getClub(fanOf).name : undefined);

// ── Leaderboard row ──────────────────────────────────────────────────────────
const LeaderRow = ({
  member,
  isMe,
  isLastPlace,
  isChampion,
  isLeader,
  onRemove,
}: {
  member: FixturesLeagueMember;
  isMe: boolean;
  isLastPlace: boolean;
  isChampion: boolean;
  isLeader: boolean;
  /** Host-only. Absent for everyone else, so no control renders. */
  onRemove?: () => void;
}) => {
  const club = clubName(member.profile?.fan_of);
  const top3 = member.rank <= 3;
  return (
    <Pressable style={[styles.row, isMe && styles.rowMe]} onPress={() => member.profile?.id && router.push(`/profile/${member.profile.id}`)}>
      <View style={styles.rankCol}>
        {isLeader ? (
          <IconCrown size={18} color={GOLD} />
        ) : isLastPlace ? (
          <IconSkull size={18} color={GRAY} />
        ) : (
          <Text style={[styles.rank, top3 && { color: GOLD }]}>{member.rank}</Text>
        )}
      </View>
      <Avatar size="l" profile={member.profile} />
      <View style={styles.info}>
        <Text numberOfLines={1} style={styles.name}>
          {member.profile?.public_name ?? "—"}
        </Text>
        {!!club && (
          <Text numberOfLines={1} style={styles.club}>
            {club}
          </Text>
        )}
      </View>
      {isChampion && <IconTrophy size={17} color={GOLD} />}
      <Text style={styles.points}>{member.points}</Text>
      {!!onRemove && (
        <Pressable
          style={styles.removeBtn}
          onPress={(e) => {
            // The whole row navigates to the profile; removing must not do both.
            e.stopPropagation();
            onRemove();
          }}
          accessibilityRole="button"
          accessibilityLabel={`Fjern ${member.profile?.public_name ?? "medlem"} fra ligaen`}
        >
          <IconUserMinus size={16} color={RED} />
        </Pressable>
      )}
    </Pressable>
  );
};

export default function LeagueWeb() {
  const { id } = useExtractedLocalSearchParams();
  const userId = useUserProfileId();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  const [view, setView] = useState<LeagueView>("overall");
  const [seasonOpen, setSeasonOpen] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState<FixturesLeagueMember | null>(null);
  const [removing, setRemoving] = useState(false);

  const { data: seasons } = useFixturesSeasons();
  const [seasonId, setSeasonId] = useState<string | undefined>();
  useEffect(() => {
    if (!seasonId && seasons?.length) setSeasonId(seasons.find((s) => s.active)?.id ?? seasons[0]?.id);
  }, [seasons, seasonId]);
  const season = seasons?.find((s) => s.id === seasonId);

  const { data: rounds } = useFixturesRounds(seasonId);
  const [roundIndex, dispatchRound] = useReducer((index: number, action: "prev" | "next" | "reset") => {
    if (!rounds) return index;
    if (action === "reset") return 0;
    if (action === "next" && index > 0) return index - 1; // newer
    if (action === "prev" && index < rounds.length - 1) return index + 1; // older
    return index;
  }, 0);
  useEffect(() => dispatchRound("reset"), [seasonId]);
  const round = rounds?.[roundIndex] ?? null;
  const roundNumber = round?.number;
  const canGoNewer = roundIndex > 0;
  const canGoOlder = roundIndex < (rounds?.length ?? 0) - 1;

  const { data: leagues, isLoading: overallLoading } = useFixturesLeagues({ seasonId, roundNumber });
  const overallLeague = useMemo(() => leagues?.find((l) => l.id === id), [leagues, id]);
  const { data: roundLeague, isLoading: roundLoading } = useFixturesLeagueRound({ leagueId: id, seasonId, roundNumber });

  const league = view === "overall" ? overallLeague : roundLeague;
  /* A React Query hook that is *disabled* reports isLoading === false — the same
     as one that finished and found nothing. Both league queries are disabled
     until the season and round resolve, so without the first clause below the
     screen renders "Ingen liga fundet" on every load before flipping to the
     table, and sticks there for good if the seasons request ever fails. */
  const resolving = !seasonId || !roundNumber;
  const loading = resolving || (view === "overall" ? overallLoading : roundLoading);

  const members = useMemo(() => league?.members ?? [], [league]);
  const meMember = members.find((m) => m.user_id === userId);
  /* Crown the top row and skull the bottom row by POSITION, not by rank value.
     Before any match is played everyone is rank 1 on 0 points, so "rank === 1"
     matches every row and "rank === lastPlaceRank" matches none of them. */
  const lastIndex = members.length - 1;
  /* From the OVERALL league, never the current view: get_league_round does not
     return `host`, so reading it off `league` would silently drop the host
     controls the moment the user switches to the Runde tab. */
  const isHost = !!overallLeague?.host && overallLeague.host === userId;

  const { mutateAsync: leaveLeague } = useLeaveFixturesLeague();
  const handleLeave = async () => {
    setLeaving(true);
    const name = league?.name;
    try {
      await leaveLeague(id);
      setConfirmLeave(false);
      router.replace("/fixtures");
      await wait(300);
      showToast({ text: name ? `Du har nu forladt "${name}"` : "Du har nu forladt ligaen", status: "success" });
    } catch {
      showToast({ text: "Kunne ikke forlade ligaen. Prøv igen.", status: "error" });
    } finally {
      setLeaving(false);
    }
  };

  const { mutateAsync: deleteLeague } = useDeleteFixturesLeague();
  const { mutateAsync: removeMember } = useRemoveFixturesLeagueMember();

  // Host only. The server re-checks — hiding the button is presentation, not the guard.
  const handleDelete = async () => {
    setDeleting(true);
    const name = league?.name;
    try {
      await deleteLeague(id);
      setConfirmDelete(false);
      router.replace("/fixtures");
      await wait(300);
      showToast({ text: name ? `"${name}" er slettet` : "Ligaen er slettet", status: "success" });
    } catch {
      showToast({ text: "Kunne ikke slette ligaen. Prøv igen.", status: "error" });
    } finally {
      setDeleting(false);
    }
  };

  const handleRemoveMember = async () => {
    if (!memberToRemove) return;
    const name = memberToRemove.profile?.public_name ?? "Medlemmet";
    setRemoving(true);
    try {
      await removeMember({ leagueId: id, userId: memberToRemove.user_id });
      setMemberToRemove(null);
      showToast({ text: `${name} er fjernet fra ligaen`, status: "success" });
    } catch {
      showToast({ text: "Kunne ikke fjerne medlemmet. Prøv igen.", status: "error" });
    } finally {
      setRemoving(false);
    }
  };

  if (!league && !loading) {
    return (
      <View style={styles.emptyPage}>
        <Text style={styles.emptyTitle}>Ingen liga fundet</Text>
        <Pressable style={styles.backBtn} onPress={() => router.replace("/fixtures")}>
          <Text style={styles.backBtnText}>Tilbage til Fixtures</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.page}>
      <ScrollView contentContainerStyle={styles.pageContent} showsVerticalScrollIndicator={false}>
        <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
          {/* Header */}
          <Text style={styles.breadcrumb}>FIXTURES / LIGA</Text>
          <View style={styles.headerRow}>
            <View style={styles.headerText}>
              <Text style={styles.h1}>{league?.name ?? "Liga"}</Text>
              <Text style={styles.subtitle}>
                {members.length} {members.length === 1 ? "deltager" : "deltagere"}
                {season && !season.active ? ` · ${season.name}` : ""}
              </Text>
            </View>
            {/* The owner gets no leave option: handing the league to an arbitrary
              member behind their back is surprising, so their way out is to
              delete it outright. */}
            {isHost ? (
              <Pressable style={styles.leaveBtn} onPress={() => setConfirmDelete(true)}>
                <IconTrash size={16} color={RED} />
                <Text style={styles.leaveBtnText}>Slet liga</Text>
              </Pressable>
            ) : (
              <Pressable style={styles.leaveBtn} onPress={() => setConfirmLeave(true)}>
                <IconLogout size={16} color={RED} />
                <Text style={styles.leaveBtnText}>Forlad liga</Text>
              </Pressable>
            )}
          </View>

          {/* Password (host only) */}
          {isHost && !!league?.password && (
            <Pressable style={styles.passwordPill} onPress={() => setPasswordVisible((v) => !v)}>
              <Text style={styles.passwordText}>{passwordVisible ? league.password : "Vis adgangskode"}</Text>
              {passwordVisible ? <IconEyeOff size={15} color={GRAY} /> : <IconEye size={15} color={GRAY} />}
            </Pressable>
          )}

          {/* Controls */}
          <View style={styles.controls}>
            <View style={styles.segment}>
              {(["overall", "round"] as LeagueView[]).map((v) => (
                <Pressable key={v} style={[styles.segmentItem, view === v && styles.segmentItemActive]} onPress={() => setView(v)}>
                  <Text style={[styles.segmentText, view === v && styles.segmentTextActive]}>{v === "overall" ? "Samlet" : "Runde"}</Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.controlsRight}>
              {/* Season selector (only when more than one season) */}
              {(seasons?.length ?? 0) > 1 && (
                <View style={styles.seasonWrap}>
                  <Pressable style={styles.seasonBtn} onPress={() => setSeasonOpen((o) => !o)}>
                    <Text style={styles.seasonBtnText}>{season?.name ?? "Sæson"}</Text>
                    <IconChevronDown size={14} color={GRAY} />
                  </Pressable>
                  {seasonOpen && (
                    <>
                      <View style={styles.seasonMenu}>
                        {seasons?.map((s) => (
                          <Pressable
                            key={s.id}
                            style={styles.seasonItem}
                            onPress={() => {
                              setSeasonId(s.id);
                              setSeasonOpen(false);
                            }}
                          >
                            <Text style={[styles.seasonItemText, s.id === seasonId && styles.seasonItemTextActive]}>{s.name}</Text>
                            {s.id === seasonId && <IconCheck size={15} color={CLOUD} />}
                          </Pressable>
                        ))}
                      </View>
                    </>
                  )}
                </View>
              )}

              {/* Round nav (round view only) */}
              {view === "round" && (
                <View style={styles.roundNav}>
                  <Pressable
                    style={[styles.roundBtn, !canGoOlder && styles.roundBtnDisabled]}
                    disabled={!canGoOlder}
                    onPress={() => dispatchRound("prev")}
                  >
                    <IconChevronLeft size={17} color={canGoOlder ? CLOUD : "rgba(250,249,251,0.3)"} />
                  </Pressable>
                  <Text style={styles.roundLabel}>Runde {round?.number ?? "—"}</Text>
                  <Pressable
                    style={[styles.roundBtn, !canGoNewer && styles.roundBtnDisabled]}
                    disabled={!canGoNewer}
                    onPress={() => dispatchRound("next")}
                  >
                    <IconChevronRight size={17} color={canGoNewer ? CLOUD : "rgba(250,249,251,0.3)"} />
                  </Pressable>
                </View>
              )}
            </View>
          </View>

          {/* Your placement — always visible above the board */}
          {meMember && members.length > 0 && (
            <View style={styles.mePanel}>
              <Text style={styles.footerLabel}>DIN PLACERING</Text>
              <View style={styles.footerRow}>
                <Text style={[styles.rank, styles.footerRank]}>{meMember.rank}</Text>
                <Avatar size="m" profile={meMember.profile} />
                <Text style={styles.footerName} numberOfLines={1}>
                  {meMember.profile?.public_name ?? "Dig"}
                </Text>
                <Text style={styles.footerPoints}>{meMember.points} pt</Text>
              </View>
            </View>
          )}

          {/* Leaderboard */}
          <View style={styles.board}>
            <View style={styles.boardHead}>
              <Text style={[styles.boardHeadText, styles.rankCol]}>#</Text>
              <Text style={[styles.boardHeadText, { flex: 1, marginLeft: 12 }]}>Deltager</Text>
              <Text style={styles.boardHeadText}>Point</Text>
            </View>

            {loading ? (
              <View style={styles.loadingWrap}>
                {[0, 1, 2, 3, 4].map((i) => (
                  <View key={i} style={styles.rowSkeleton} />
                ))}
              </View>
            ) : members.length === 0 ? (
              <Text style={styles.emptyBoard}>Ingen deltagere i denne visning endnu.</Text>
            ) : (
              members.map((m, i) => (
                <LeaderRow
                  key={`${view}-${m.user_id}`}
                  member={m}
                  isMe={m.user_id === userId}
                  isLastPlace={members.length > 1 && i === lastIndex}
                  isLeader={i === 0}
                  onRemove={isHost && m.user_id !== userId ? () => setMemberToRemove(m) : undefined}
                  isChampion={!!league?.defending_champion && m.profile?.id === league.defending_champion}
                />
              ))
            )}
          </View>
        </View>
      </ScrollView>

      {/* Leave confirm */}
      {confirmLeave && (
        <View style={styles.overlay}>
          <Pressable style={styles.overlayBackdrop} onPress={() => !leaving && setConfirmLeave(false)} />
          <View style={styles.dialog}>
            <Text style={styles.dialogTitle}>Forlad ligaen?</Text>
            <Text style={styles.dialogBody}>
              Er du sikker på, at du vil forlade {league?.name ? `"${league.name}"` : "ligaen"}? Du kan altid tilmelde dig igen senere.
            </Text>
            <Pressable style={styles.dialogDanger} onPress={handleLeave} disabled={leaving}>
              <Text style={styles.dialogDangerText}>{leaving ? "Forlader…" : "Ja, forlad liga"}</Text>
            </Pressable>
            <Pressable onPress={() => !leaving && setConfirmLeave(false)}>
              <Text style={styles.dialogCancel}>Fortryd</Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* Delete confirm (host) */}
      {confirmDelete && (
        <View style={styles.overlay}>
          <Pressable style={styles.overlayBackdrop} onPress={() => !deleting && setConfirmDelete(false)} />
          <View style={styles.dialog}>
            <Text style={styles.dialogTitle}>Slet ligaen?</Text>
            <Text style={styles.dialogBody}>
              {league?.name ? `"${league.name}"` : "Ligaen"} slettes for alle medlemmer. Det kan ikke fortrydes.
            </Text>
            <Pressable style={styles.dialogDanger} onPress={handleDelete} disabled={deleting}>
              <Text style={styles.dialogDangerText}>{deleting ? "Sletter…" : "Ja, slet liga"}</Text>
            </Pressable>
            <Pressable onPress={() => !deleting && setConfirmDelete(false)}>
              <Text style={styles.dialogCancel}>Fortryd</Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* Remove member confirm (host) */}
      {!!memberToRemove && (
        <View style={styles.overlay}>
          <Pressable style={styles.overlayBackdrop} onPress={() => !removing && setMemberToRemove(null)} />
          <View style={styles.dialog}>
            <Text style={styles.dialogTitle}>Fjern medlem?</Text>
            <Text style={styles.dialogBody}>
              {memberToRemove.profile?.public_name ?? "Medlemmet"} fjernes fra {league?.name ? `"${league.name}"` : "ligaen"}. De kan tilmelde
              sig igen med adgangskoden.
            </Text>
            <Pressable style={styles.dialogDanger} onPress={handleRemoveMember} disabled={removing}>
              <Text style={styles.dialogDangerText}>{removing ? "Fjerner…" : "Ja, fjern medlem"}</Text>
            </Pressable>
            <Pressable onPress={() => !removing && setMemberToRemove(null)}>
              <Text style={styles.dialogCancel}>Fortryd</Text>
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: DARK },
  pageContent: { flexGrow: 1, paddingBottom: 60 },
  inner: { paddingHorizontal: 20, paddingTop: 24 },
  innerDesktop: { paddingHorizontal: 40, paddingTop: 28 },

  breadcrumb: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 1.5, color: GOLD, marginBottom: 10 },
  headerRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 12, marginBottom: 14 },
  headerText: { minWidth: 200, flexShrink: 1 },
  h1: { fontFamily: "Anton", fontSize: 30, color: CLOUD, marginBottom: 6 },
  subtitle: { fontFamily: "Inter", fontSize: 13.5, color: GRAY },
  removeBtn: {
    width: 30,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    marginLeft: 4,
  },
  leaveBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.3)",
    backgroundColor: "rgba(248,113,113,0.08)",
    borderRadius: 10,
    paddingVertical: 9,
    paddingHorizontal: 14,
  },
  leaveBtnText: { fontFamily: "InterSemiBold", fontSize: 13, color: RED },

  passwordPill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 8,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 14,
    marginBottom: 14,
  },
  passwordText: { fontFamily: "InterSemiBold", fontSize: 13, color: CLOUD, letterSpacing: 0.3 },

  controls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 18,
    position: "relative",
    zIndex: 100,
  },
  segment: { flexDirection: "row", backgroundColor: PANEL, borderWidth: 1, borderColor: BORDER, borderRadius: 12, padding: 4 },
  segmentItem: { paddingVertical: 9, paddingHorizontal: 22, borderRadius: 9 },
  segmentItemActive: { backgroundColor: GOLD },
  segmentText: { fontFamily: "InterSemiBold", fontSize: 13, color: GRAY },
  segmentTextActive: { color: DARK },
  controlsRight: { flexDirection: "row", alignItems: "center", gap: 10 },

  seasonWrap: { position: "relative", zIndex: 200 },
  seasonBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 42,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: PANEL,
  },
  seasonBtnText: { fontFamily: "InterSemiBold", fontSize: 13, color: CLOUD },
  seasonMenu: {
    position: "absolute",
    top: 48,
    right: 0,
    minWidth: 180,
    backgroundColor: "#160020",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    borderRadius: 10,
    paddingVertical: 6,
    zIndex: 50,
    boxShadow: "0 12px 32px rgba(0,0,0,0.5)",
  },
  seasonItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  seasonItemText: { fontFamily: "Inter", fontSize: 14, color: "rgba(250,249,251,0.6)" },
  seasonItemTextActive: { fontFamily: "InterSemiBold", color: CLOUD },

  roundNav: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 10,
    padding: 4,
  },
  roundBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.04)",
  },
  roundBtnDisabled: { opacity: 0.5 },
  roundLabel: { fontFamily: "InterSemiBold", fontSize: 13, color: CLOUD, minWidth: 92, textAlign: "center" },

  board: { backgroundColor: PANEL, borderWidth: 1, borderColor: BORDER, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 6 },
  boardHead: { flexDirection: "row", alignItems: "center", paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: BORDER },
  boardHeadText: { fontFamily: "InterSemiBold", fontSize: 10, letterSpacing: 1, color: GRAY, textTransform: "uppercase" },

  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, borderRadius: 12, paddingHorizontal: 6 },
  rowMe: { backgroundColor: GOLD_SOFT, borderWidth: 1, borderColor: "rgba(242,201,76,0.35)" },
  rankCol: { width: 34, alignItems: "center", justifyContent: "center" },
  rank: { fontFamily: "Anton", fontSize: 16, color: CLOUD },
  info: { flex: 1, gap: 2 },
  name: { fontFamily: "InterSemiBold", fontSize: 14.5, color: CLOUD },
  club: { fontFamily: "Inter", fontSize: 12, color: GRAY },
  points: { fontFamily: "Anton", fontSize: 18, color: CLOUD, minWidth: 44, textAlign: "right" },

  loadingWrap: { paddingVertical: 8, gap: 10 },
  rowSkeleton: { height: 52, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.04)" },
  emptyBoard: { fontFamily: "Inter", fontSize: 14, color: GRAY, textAlign: "center", paddingVertical: 40 },

  mePanel: {
    backgroundColor: GOLD_SOFT,
    borderWidth: 1,
    borderColor: "rgba(242,201,76,0.3)",
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 14,
  },
  footerLabel: { fontFamily: "InterSemiBold", fontSize: 9.5, letterSpacing: 1.4, color: GOLD, marginBottom: 6 },
  footerRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  footerRank: { fontSize: 18, minWidth: 28 },
  footerName: { flex: 1, fontFamily: "InterSemiBold", fontSize: 14, color: CLOUD },
  footerPoints: { fontFamily: "Anton", fontSize: 18, color: GOLD },

  /* A sibling of the ScrollView inside the full-screen root view — the native
     stand-in for the web's `position: fixed`. */
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1100,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  overlayBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(3,0,6,0.8)" },
  dialog: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 18,
    padding: 24,
    gap: 12,
    alignItems: "center",
  },
  dialogTitle: { fontFamily: "Anton", fontSize: 20, color: CLOUD },
  dialogBody: { fontFamily: "Inter", fontSize: 14, lineHeight: 21, color: GRAY, textAlign: "center" },
  dialogDanger: {
    alignSelf: "stretch",
    backgroundColor: "rgba(248,113,113,0.12)",
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.3)",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 4,
  },
  dialogDangerText: { fontFamily: "InterSemiBold", fontSize: 14, color: RED },
  dialogCancel: { fontFamily: "InterSemiBold", fontSize: 13, color: GRAY, paddingVertical: 6 },

  emptyPage: { flex: 1, backgroundColor: DARK, alignItems: "center", justifyContent: "center", gap: 16, padding: 24 },
  emptyTitle: { fontFamily: "Anton", fontSize: 22, color: CLOUD },
  backBtn: { backgroundColor: GOLD, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 24 },
  backBtnText: { fontFamily: "InterSemiBold", fontSize: 13, color: DARK, textTransform: "uppercase", letterSpacing: 0.5 },
});
