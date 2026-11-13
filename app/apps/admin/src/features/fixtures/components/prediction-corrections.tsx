'use client';

import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

type FoundUser = { id: string; name: string; email: string };
type RoundOption = { number: number; starts_at: string };
type MatchPrediction = {
  matchId: string;
  home: string;
  away: string;
  startsAt: string;
  state: number;
  finished: boolean;
  actualHome: number | null;
  actualAway: number | null;
  predHome: number | null;
  predAway: number | null;
  points: number | null;
  motw: boolean;
};
type LogEntry = {
  id: string;
  adminEmail: string;
  memberName: string;
  match: string;
  oldHome: number | null;
  oldAway: number | null;
  oldPoints: number | null;
  newHome: number | null;
  newAway: number | null;
  newPoints: number | null;
  reason: string | null;
  createdAt: string;
};

const fmt = (iso: string) =>
  new Date(iso).toLocaleString('da-DK', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** Mirror of the DB scoring (update_submission_points): exact 9, goal-diff 4,
 *  correct outcome 3, else 0, ×2 for match-of-the-week. Null until the match is played. */
function predictPoints(ph: number, pa: number, ah: number | null, aa: number | null, motw: boolean): number | null {
  if (ah == null || aa == null) return null;
  let base = 0;
  if (ph === ah && pa === aa) base = 9;
  else if (ph - pa === ah - aa) base = 4;
  else if (Math.sign(ph - pa) === Math.sign(ah - aa)) base = 3;
  return base * (motw ? 2 : 1);
}

export function PredictionCorrections() {
  const [email, setEmail] = useState('');
  const [user, setUser] = useState<FoundUser | null>(null);
  const [seasonName, setSeasonName] = useState('');
  const [rounds, setRounds] = useState<RoundOption[]>([]);
  const [round, setRound] = useState<string>('');
  const [matches, setMatches] = useState<MatchPrediction[]>([]);
  const [drafts, setDrafts] = useState<Record<string, { home: string; away: string }>>({});
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<MatchPrediction | null>(null);
  const [log, setLog] = useState<LogEntry[]>([]);

  async function loadLog() {
    try {
      const res = await fetch('/api/fixtures/corrections?log=1');
      const json = await res.json();
      if (res.ok) setLog(json.log ?? []);
    } catch {
      /* non-critical */
    }
  }
  useEffect(() => {
    loadLog();
  }, []);

  async function findUser() {
    if (!email.trim()) return;
    setLoading(true);
    setUser(null);
    setMatches([]);
    setRound('');
    try {
      const res = await fetch(`/api/fixtures/corrections?email=${encodeURIComponent(email.trim())}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Bruger ikke fundet');
      setUser(json.user);
      setSeasonName(json.season?.name ?? '');
      setRounds(json.rounds ?? []);
      if (json.rounds?.[0]) loadRound(json.user.id, String(json.rounds[0].number));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Fejl');
    } finally {
      setLoading(false);
    }
  }

  async function loadRound(userId: string, roundNumber: string) {
    setRound(roundNumber);
    setLoading(true);
    try {
      const res = await fetch(`/api/fixtures/corrections?userId=${userId}&round=${roundNumber}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Kunne ikke hente runde');
      const preds: MatchPrediction[] = json.predictions ?? [];
      setMatches(preds);
      const d: Record<string, { home: string; away: string }> = {};
      preds.forEach((p) => (d[p.matchId] = { home: p.predHome?.toString() ?? '', away: p.predAway?.toString() ?? '' }));
      setDrafts(d);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Fejl');
    } finally {
      setLoading(false);
    }
  }

  function setDraft(matchId: string, side: 'home' | 'away', value: string) {
    setDrafts((d) => ({ ...d, [matchId]: { ...d[matchId], [side]: value.replace(/[^0-9]/g, '').slice(0, 2) } }));
  }

  function requestSave(m: MatchPrediction) {
    const d = drafts[m.matchId];
    if (!d || d.home === '' || d.away === '') {
      toast.error('Angiv begge scorer');
      return;
    }
    if (!reason.trim()) {
      toast.error('Angiv en årsag (fx support-ticket)');
      return;
    }
    if (m.finished) {
      setConfirm(m); // played match → confirm first
      return;
    }
    save(m);
  }

  async function save(m: MatchPrediction) {
    if (!user) return;
    const d = drafts[m.matchId];
    setSavingId(m.matchId);
    setConfirm(null);
    try {
      const res = await fetch('/api/fixtures/corrections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, matchId: m.matchId, home: Number(d.home), away: Number(d.away), reason: reason.trim() }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Kunne ikke rette');
      const r = json.result as { oldPoints: number | null; newPoints: number };
      setMatches((ms) =>
        ms.map((x) =>
          x.matchId === m.matchId ? { ...x, predHome: Number(d.home), predAway: Number(d.away), points: r.newPoints } : x,
        ),
      );
      toast.success(`Rettet — point: ${r.oldPoints ?? 0} → ${r.newPoints}`);
      loadLog();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Fejl');
    } finally {
      setSavingId(null);
    }
  }

  const confirmPreview = useMemo(() => {
    if (!confirm) return null;
    const d = drafts[confirm.matchId];
    if (!d) return null;
    return predictPoints(Number(d.home), Number(d.away), confirm.actualHome, confirm.actualAway, confirm.motw);
  }, [confirm, drafts]);

  return (
    <div className='flex flex-col gap-4'>
      {/* User search */}
      <Card>
        <CardContent className='flex flex-wrap items-end gap-3 py-4'>
          <div className='flex flex-col gap-1'>
            <Label>Medlemmets email</Label>
            <Input
              className='w-72'
              placeholder='navn@eksempel.dk'
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && findUser()}
            />
          </div>
          <Button disabled={loading} onClick={findUser}>
            Find bruger
          </Button>
          {user && (
            <div className='text-muted-foreground ml-2 text-sm'>
              <span className='text-foreground font-medium'>{user.name}</span> · {user.email}
              {seasonName ? ` · sæson ${seasonName}` : ''}
            </div>
          )}
        </CardContent>
      </Card>

      {user && rounds.length > 0 && (
        <div className='flex flex-wrap items-end gap-4'>
          <div className='flex flex-col gap-1'>
            <Label>Runde</Label>
            <Select value={round} onValueChange={(v) => loadRound(user.id, v)}>
              <SelectTrigger className='w-44'>
                <SelectValue placeholder='Vælg runde' />
              </SelectTrigger>
              <SelectContent>
                {rounds.map((r) => (
                  <SelectItem key={r.number} value={String(r.number)}>
                    Runde {r.number} · {fmt(r.starts_at)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className='flex flex-1 flex-col gap-1'>
            <Label>Årsag (påkrævet — fx support-ticket)</Label>
            <Input
              className='max-w-lg'
              placeholder='Support #1234 — gættet blev ikke gemt'
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
        </div>
      )}

      {matches.length > 0 && (
        <div className='overflow-x-auto rounded-lg border'>
          <table className='w-full text-sm'>
            <thead>
              <tr className='text-muted-foreground border-b text-left'>
                <th className='p-3 font-medium'>Kamp</th>
                <th className='p-3 font-medium'>Status</th>
                <th className='p-3 font-medium'>Resultat</th>
                <th className='p-3 font-medium'>Gæt</th>
                <th className='p-3 text-right font-medium'>Point</th>
                <th className='p-3 text-right font-medium'>Handling</th>
              </tr>
            </thead>
            <tbody>
              {matches.map((m) => {
                const d = drafts[m.matchId] ?? { home: '', away: '' };
                const dirty = d.home !== (m.predHome?.toString() ?? '') || d.away !== (m.predAway?.toString() ?? '');
                const preview =
                  dirty && d.home !== '' && d.away !== ''
                    ? predictPoints(Number(d.home), Number(d.away), m.actualHome, m.actualAway, m.motw)
                    : null;
                return (
                  <tr key={m.matchId} className='border-b last:border-0'>
                    <td className='p-3 font-medium whitespace-nowrap'>
                      {m.home} – {m.away}
                      {m.motw && <Badge variant='outline' className='ml-2'>MOTW</Badge>}
                      <div className='text-muted-foreground text-xs font-normal'>{fmt(m.startsAt)}</div>
                    </td>
                    <td className='p-3'>
                      {m.finished ? <Badge variant='secondary'>Spillet</Badge> : <Badge variant='outline'>Kommende</Badge>}
                    </td>
                    <td className='p-3 tabular-nums'>{m.actualHome != null ? `${m.actualHome} – ${m.actualAway}` : '—'}</td>
                    <td className='p-3'>
                      <div className='flex items-center gap-1'>
                        <Input className='w-12 text-center' inputMode='numeric' value={d.home} onChange={(e) => setDraft(m.matchId, 'home', e.target.value)} />
                        <span>–</span>
                        <Input className='w-12 text-center' inputMode='numeric' value={d.away} onChange={(e) => setDraft(m.matchId, 'away', e.target.value)} />
                      </div>
                    </td>
                    <td className='p-3 text-right tabular-nums'>
                      {m.points ?? '—'}
                      {preview != null && <span className='text-muted-foreground'> → {preview}p</span>}
                    </td>
                    <td className='p-3 text-right'>
                      <Button size='sm' variant={dirty ? 'default' : 'outline'} disabled={!dirty || savingId === m.matchId} onClick={() => requestSave(m)}>
                        {savingId === m.matchId ? 'Gemmer…' : 'Gem'}
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Audit log */}
      <Card>
        <CardHeader className='pb-2'>
          <CardTitle className='text-base'>Seneste rettelser</CardTitle>
        </CardHeader>
        <CardContent>
          {log.length === 0 ? (
            <p className='text-muted-foreground text-sm'>Ingen rettelser endnu.</p>
          ) : (
            <div className='overflow-x-auto'>
              <table className='w-full text-sm'>
                <thead>
                  <tr className='text-muted-foreground border-b text-left'>
                    <th className='p-2 font-medium'>Tid</th>
                    <th className='p-2 font-medium'>Admin</th>
                    <th className='p-2 font-medium'>Medlem</th>
                    <th className='p-2 font-medium'>Kamp</th>
                    <th className='p-2 font-medium'>Ændring</th>
                    <th className='p-2 font-medium'>Årsag</th>
                  </tr>
                </thead>
                <tbody>
                  {log.map((e) => (
                    <tr key={e.id} className='border-b last:border-0'>
                      <td className='text-muted-foreground p-2 whitespace-nowrap'>{fmt(e.createdAt)}</td>
                      <td className='p-2 whitespace-nowrap'>{e.adminEmail}</td>
                      <td className='p-2 whitespace-nowrap'>{e.memberName}</td>
                      <td className='p-2 whitespace-nowrap'>{e.match}</td>
                      <td className='p-2 whitespace-nowrap tabular-nums'>
                        {e.oldHome != null ? `${e.oldHome}–${e.oldAway}` : '∅'} ({e.oldPoints ?? 0}p) →{' '}
                        {e.newHome}–{e.newAway} ({e.newPoints ?? 0}p)
                      </td>
                      <td className='text-muted-foreground p-2'>{e.reason ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Finished-match confirmation */}
      <AlertDialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Rette et spillet kamp-gæt?</AlertDialogTitle>
            <AlertDialogDescription>
              {confirm && (
                <>
                  <b>{confirm.home} – {confirm.away}</b> er allerede spillet (resultat {confirm.actualHome}–{confirm.actualAway}).
                  Det nye gæt giver <b>{confirmPreview ?? 0} point</b> (var {confirm.points ?? 0}). Point omregnes og placeringer
                  rykker. Handlingen logges med din email og årsagen.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuller</AlertDialogCancel>
            <AlertDialogAction onClick={() => confirm && save(confirm)}>Ret og omregn</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
