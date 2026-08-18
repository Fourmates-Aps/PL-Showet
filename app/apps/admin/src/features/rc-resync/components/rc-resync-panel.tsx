'use client';

import { useState } from 'react';
import { IconAlertTriangle, IconClockHour3, IconPlayerPlay } from '@tabler/icons-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface ResyncResult {
  dryRun: boolean;
  downgrade: boolean;
  fullScan?: boolean;
  scanned: number;
  upgraded: number;
  downgraded: number;
  unchanged: number;
  failed: number;
  nextAfter: string | null;
  changes: { id: string; from: boolean; to: boolean }[];
}

type Mode = 'full' | 'ids';

const parseIds = (text: string) =>
  Array.from(new Set(text.split(/[\s,]+/).map((s) => s.trim()).filter(Boolean)));

export function RcResyncPanel() {
  const [dryRun, setDryRun] = useState(true);
  const [downgrade, setDowngrade] = useState(true);
  const [mode, setMode] = useState<Mode>('full');
  const [idsText, setIdsText] = useState('');
  const [limit, setLimit] = useState(1000);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<ResyncResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async (after?: string | null) => {
    const ids = mode === 'ids' ? parseIds(idsText) : [];
    if (mode === 'ids' && ids.length === 0) {
      toast.error('Enter at least one user id.');
      return;
    }
    setRunning(true);
    setError(null);
    const payload =
      mode === 'ids'
        ? { dryRun, downgrade, userIds: ids }
        : { dryRun, downgrade, fullScan: true, limit, after: after ?? null };
    try {
      const r = await fetch('/api/rc-resync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await r.json();
      if (!r.ok) throw new Error(json?.error ?? 'Run failed.');
      setResult(json as ResyncResult);
      toast.success(json.dryRun ? 'Dry run complete.' : 'Sync applied.');
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Run failed.';
      setError(msg);
      toast.error(msg);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className='flex flex-col gap-6'>
      <Card>
        <CardHeader>
          <CardTitle>RevenueCat membership sync</CardTitle>
          <CardDescription>
            Reconcile profiles.is_member with RevenueCat. Fixes members that drifted because a webhook was missed.
          </CardDescription>
        </CardHeader>
        <CardContent className='flex flex-col gap-5'>
          <div className='text-muted-foreground flex items-center gap-2 text-sm'>
            <IconClockHour3 className='size-4' />
            Runs automatically every night at 03:00 UTC. Use this to run it now.
          </div>

          <div className='grid gap-4 sm:grid-cols-2'>
            <div className='flex items-center justify-between rounded-lg border p-3'>
              <div>
                <p className='font-medium'>Dry run</p>
                <p className='text-muted-foreground text-xs'>Report only — apply nothing.</p>
              </div>
              <Switch checked={dryRun} onCheckedChange={setDryRun} />
            </div>
            <div className='flex items-center justify-between rounded-lg border p-3'>
              <div>
                <p className='font-medium'>Allow downgrades</p>
                <p className='text-muted-foreground text-xs'>Also clear is_member when RC is inactive.</p>
              </div>
              <Switch checked={downgrade} onCheckedChange={setDowngrade} />
            </div>
          </div>

          <div className='grid gap-4 sm:grid-cols-2'>
            <div className='flex flex-col gap-1.5'>
              <Label>Scope</Label>
              <Select value={mode} onValueChange={(v) => setMode(v as Mode)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='full'>Full scan (all users)</SelectItem>
                  <SelectItem value='ids'>Specific user ids</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {mode === 'full' ? (
              <div className='flex flex-col gap-1.5'>
                <Label htmlFor='limit'>Page size</Label>
                <Input
                  id='limit'
                  type='number'
                  value={limit}
                  onChange={(e) => setLimit(Number(e.target.value))}
                  min={1}
                  max={5000}
                />
              </div>
            ) : null}
          </div>

          {mode === 'ids' ? (
            <div className='flex flex-col gap-1.5'>
              <Label htmlFor='ids'>User ids (one per line, or comma-separated)</Label>
              <Textarea
                id='ids'
                value={idsText}
                onChange={(e) => setIdsText(e.target.value)}
                rows={4}
                placeholder='12d4b7ed-…&#10;89e3af34-…'
              />
            </div>
          ) : null}

          {!dryRun ? (
            <div className='flex gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-xs'>
              <IconAlertTriangle className='mt-0.5 size-4 shrink-0 text-amber-500' />
              <span>
                Live run — this writes is_member. {downgrade ? 'Downgrades are ON: users RevenueCat no longer shows as active will be set to free.' : 'Downgrades OFF: only upgrades apply.'} Run a dry run first.
              </span>
            </div>
          ) : null}

          <div>
            <Button onClick={() => run()} disabled={running}>
              <IconPlayerPlay className='mr-2 size-4' />
              {running ? 'Running…' : dryRun ? 'Run dry run' : 'Run sync'}
            </Button>
          </div>

          {error ? <p className='text-destructive text-sm'>{error}</p> : null}
        </CardContent>
      </Card>

      {result ? (
        <Card>
          <CardHeader>
            <CardTitle className='flex items-center gap-2'>
              Result
              <Badge variant={result.dryRun ? 'secondary' : 'default'}>{result.dryRun ? 'Dry run' : 'Applied'}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className='flex flex-col gap-4'>
            <div className='grid grid-cols-2 gap-3 sm:grid-cols-5'>
              {[
                { label: 'Scanned', value: result.scanned },
                { label: 'Upgraded', value: result.upgraded },
                { label: 'Downgraded', value: result.downgraded },
                { label: 'Unchanged', value: result.unchanged },
                { label: 'Failed', value: result.failed },
              ].map((s) => (
                <div key={s.label} className='bg-muted/40 rounded-lg border p-3'>
                  <p className='text-xl font-semibold'>{s.value}</p>
                  <p className='text-muted-foreground text-xs'>{s.label}</p>
                </div>
              ))}
            </div>

            {result.nextAfter ? (
              <div className='flex items-center justify-between rounded-lg border p-3 text-sm'>
                <span className='text-muted-foreground'>More users remain (paged). Continue from the cursor.</span>
                <Button variant='outline' size='sm' disabled={running} onClick={() => run(result.nextAfter)}>
                  Continue
                </Button>
              </div>
            ) : null}

            {result.changes.length > 0 ? (
              <div>
                <p className='mb-2 text-sm font-medium'>
                  Changes {result.dryRun ? '(would apply)' : '(applied)'} — showing up to {result.changes.length}
                </p>
                <div className='max-h-72 overflow-auto rounded-lg border'>
                  <table className='w-full text-sm'>
                    <thead className='bg-muted sticky top-0'>
                      <tr>
                        <th className='p-2 text-left font-medium'>User id</th>
                        <th className='p-2 text-left font-medium'>is_member</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.changes.map((c) => (
                        <tr key={c.id} className='border-t'>
                          <td className='p-2 font-mono text-xs'>{c.id}</td>
                          <td className='p-2'>
                            {String(c.from)} → <strong>{String(c.to)}</strong>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <p className='text-muted-foreground text-sm'>No changes.</p>
            )}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
