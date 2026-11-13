'use client';

import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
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
};

const fmt = (iso: string) =>
  new Date(iso).toLocaleString('da-DK', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export function PredictionCorrections() {
  const [email, setEmail] = useState('');
  const [user, setUser] = useState<FoundUser | null>(null);
  const [seasonName, setSeasonName] = useState('');
  const [rounds, setRounds] = useState<RoundOption[]>([]);
  const [round, setRound] = useState<string>('');
  const [matches, setMatches] = useState<MatchPrediction[]>([]);
  const [drafts, setDrafts] = useState<Record<string, { home: string; away: string }>>({});
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<MatchPrediction | null>(null);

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
        body: JSON.stringify({ userId: user.id, matchId: m.matchId, home: Number(d.home), away: Number(d.away) }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Kunne ikke rette');
      const r = json.result as { oldPoints: number | null; newPoints: number };
      setMatches((ms) =>
        ms.map((x) =>
          x.matchId === m.matchId
            ? { ...x, predHome: Number(d.home), predAway: Number(d.away), points: r.newPoints }
            : x,
        ),
      );
      toast.success(`Rettet — point: ${r.oldPoints ?? 0} → ${r.newPoints}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Fejl');
    } finally {
      setSavingId(null);
    }
  }

  const stateBadge = (m: MatchPrediction) =>
    m.finished ? (
      <Badge variant='secondary'>Spillet</Badge>
    ) : (
      <Badge variant='outline'>Kommende</Badge>
    );

  const activeRoundLabel = useMemo(() => (round ? `Runde ${round}` : 'Vælg runde'), [round]);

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
        <div className='flex items-center gap-3'>
          <Label>Runde</Label>
          <Select value={round} onValueChange={(v) => loadRound(user.id, v)}>
            <SelectTrigger className='w-44'>
              <SelectValue placeholder={activeRoundLabel} />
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
                return (
                  <tr key={m.matchId} className='border-b last:border-0'>
                    <td className='p-3 font-medium whitespace-nowrap'>
                      {m.home} – {m.away}
                      <div className='text-muted-foreground text-xs font-normal'>{fmt(m.startsAt)}</div>
                    </td>
                    <td className='p-3'>{stateBadge(m)}</td>
                    <td className='p-3 tabular-nums'>
                      {m.actualHome != null ? `${m.actualHome} – ${m.actualAway}` : '—'}
                    </td>
                    <td className='p-3'>
                      <div className='flex items-center gap-1'>
                        <Input
                          className='w-12 text-center'
                          inputMode='numeric'
                          value={d.home}
                          onChange={(e) => setDraft(m.matchId, 'home', e.target.value)}
                        />
                        <span>–</span>
                        <Input
                          className='w-12 text-center'
                          inputMode='numeric'
                          value={d.away}
                          onChange={(e) => setDraft(m.matchId, 'away', e.target.value)}
                        />
                      </div>
                    </td>
                    <td className='p-3 text-right tabular-nums'>{m.points ?? '—'}</td>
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

      {/* Finished-match confirmation */}
      <AlertDialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Rette et spillet kamp-gæt?</AlertDialogTitle>
            <AlertDialogDescription>
              {confirm && (
                <>
                  <b>{confirm.home} – {confirm.away}</b> er allerede spillet (resultat {confirm.actualHome}–{confirm.actualAway}).
                  Du ændrer et gæt, der allerede er bedømt, hvilket omregner point og rykker placeringer. Handlingen logges.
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
