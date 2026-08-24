'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  IconAlertTriangle,
  IconClockHour3,
  IconDeviceFloppy,
  IconGift,
  IconPlus,
  IconRefresh,
  IconTrash,
  IconTrophy
} from '@tabler/icons-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import ImageUploader from '@/components/ui/image-uploader';
import type { PrizeRow, PrizeStatus } from '@/app/api/prize-draws/prizes/route';
import { cphLocalInputToUtcISO, defaultDrawLocalInput, utcISOToCphLocalInput } from '@/lib/draw-schedule';

// `drawTime` is an <input type="datetime-local"> value ("YYYY-MM-DDTHH:mm"),
// read as a Europe/Copenhagen wall clock and converted to UTC only on save.
type Draft = { title: string; description: string; image: string; drawTime: string };

const toDraft = (p: PrizeRow): Draft => ({
  title: p.title ?? '',
  description: p.description ?? '',
  image: p.image ?? '',
  drawTime: p.draw_time ? utcISOToCphLocalInput(p.draw_time) : ''
});

const emptyDraft = (): Draft => ({ title: '', description: '', image: '', drawTime: defaultDrawLocalInput() });

const draftToBody = (d: Draft) => ({
  title: d.title.trim(),
  description: d.description.trim(),
  image: d.image.trim() || null,
  draw_time: cphLocalInputToUtcISO(d.drawTime)
});

/** A draft is only saveable with a title and a complete, parseable draw date/time. */
const isDraftValid = (d: Draft) => d.title.trim().length > 0 && cphLocalInputToUtcISO(d.drawTime) !== null;

const drawTimeLabel = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', {
    timeZone: 'Europe/Copenhagen',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  });

const STATUS_BADGE: Record<PrizeStatus, { label: string; cls: string }> = {
  scheduled: { label: 'Scheduled', cls: '' },
  drawing: { label: 'Drawing…', cls: 'bg-amber-500/15 text-amber-500 border-amber-500/30' },
  completed: { label: 'Completed', cls: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30' },
  cancelled: { label: 'Cancelled', cls: 'text-muted-foreground' }
};

async function createPrize(d: Draft) {
  const res = await fetch('/api/prize-draws/prizes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(draftToBody(d))
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error || `Create failed (${res.status})`);
  return json;
}
async function updatePrize(id: string, d: Draft) {
  const res = await fetch('/api/prize-draws/prizes', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, ...draftToBody(d) })
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error || `Save failed (${res.status})`);
  return json;
}
async function deletePrize(id: string) {
  const res = await fetch(`/api/prize-draws/prizes?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error || `Delete failed (${res.status})`);
  return json;
}

function PrizeFields({
  draft,
  setDraft,
  disabled
}: {
  draft: Draft;
  setDraft: React.Dispatch<React.SetStateAction<Draft>>;
  disabled: boolean;
}) {
  return (
    <div className='grid gap-6 md:grid-cols-2'>
      <div className='flex flex-col gap-4'>
        <div className='grid gap-1.5'>
          <Label>
            Prize title <span className='text-destructive'>*</span>
          </Label>
          <Input
            value={draft.title}
            onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
            placeholder='e.g. Weekly iPhone 17 Pro'
            aria-invalid={draft.title.trim().length === 0}
            disabled={disabled}
          />
        </div>
        <div className='grid gap-1.5'>
          <Label>Description</Label>
          <Textarea
            value={draft.description}
            onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
            placeholder='Short description shown to members'
            rows={2}
            disabled={disabled}
          />
        </div>
        <div className='grid gap-1.5'>
          <Label className='flex items-center gap-1.5'>
            <IconClockHour3 className='text-muted-foreground h-4 w-4' />
            Draw date &amp; time <span className='text-destructive'>*</span>
          </Label>
          <Input
            type='datetime-local'
            value={draft.drawTime}
            onChange={(e) => setDraft((d) => ({ ...d, drawTime: e.target.value }))}
            aria-invalid={cphLocalInputToUtcISO(draft.drawTime) === null}
            disabled={disabled}
          />
          <p className='text-muted-foreground text-xs'>Local time (Europe/Copenhagen). The winner is drawn automatically at this moment.</p>
        </div>
      </div>
      <div className='grid gap-1.5'>
        <Label>Prize image</Label>
        <ImageUploader
          value={draft.image}
          onChange={(url) => setDraft((d) => ({ ...d, image: url }))}
          onClear={() => setDraft((d) => ({ ...d, image: '' }))}
          disabled={disabled}
        />
      </div>
    </div>
  );
}

function ExistingCard({ prize, position }: { prize: PrizeRow; position?: number }) {
  const qc = useQueryClient();
  const [draft, setDraft] = React.useState<Draft>(toDraft(prize));
  const editable = prize.status === 'scheduled';

  React.useEffect(() => {
    setDraft(toDraft(prize));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prize.title, prize.description, prize.image, prize.draw_time, prize.status]);

  const dirty = JSON.stringify(draft) !== JSON.stringify(toDraft(prize));
  const valid = isDraftValid(draft);

  const save = useMutation({
    mutationFn: () => updatePrize(prize.id, draft),
    onSuccess: () => {
      toast.success('Prize saved');
      qc.invalidateQueries({ queryKey: ['prize-draws'] });
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : 'Could not save')
  });
  const remove = useMutation({
    mutationFn: () => deletePrize(prize.id),
    onSuccess: () => {
      toast.success('Prize removed');
      qc.invalidateQueries({ queryKey: ['prize-draws'] });
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : 'Could not remove')
  });

  const busy = save.isPending || remove.isPending;
  const badge = STATUS_BADGE[prize.status];

  return (
    <Card>
      <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-3'>
        <CardTitle className='flex items-center gap-2 text-base'>
          {typeof position === 'number' && (
            <span className='bg-muted text-muted-foreground flex h-6 min-w-6 items-center justify-center rounded px-1.5 text-xs font-semibold'>
              {position + 1}
            </span>
          )}
          <IconClockHour3 className='text-muted-foreground h-4 w-4' />
          {drawTimeLabel(prize.draw_time)}
        </CardTitle>
        <Badge variant='outline' className={badge.cls}>
          {badge.label}
        </Badge>
      </CardHeader>
      <CardContent>
        {editable ? (
          <PrizeFields draft={draft} setDraft={setDraft} disabled={busy} />
        ) : (
          <div className='flex flex-col gap-2'>
            <p className='text-lg font-semibold'>{prize.title}</p>
            {prize.description && <p className='text-muted-foreground text-sm'>{prize.description}</p>}
            {prize.status === 'completed' && (
              <div className='mt-2 flex items-center gap-2 text-sm'>
                <IconTrophy className='h-4 w-4 text-amber-500' />
                <span className='text-muted-foreground'>Winner:</span>
                <span className='font-medium'>{prize.winner_name || '—'}</span>
              </div>
            )}
          </div>
        )}

        <div className='mt-5 flex flex-wrap items-center gap-3'>
          {editable && (
            <>
              <Button size='sm' onClick={() => save.mutate()} disabled={!valid || !dirty || busy}>
                <IconDeviceFloppy className='mr-1.5 h-4 w-4' />
                {save.isPending ? 'Saving…' : 'Save'}
              </Button>
              <Button
                size='sm'
                variant='outline'
                disabled={busy}
                onClick={() => {
                  if (window.confirm('Cancel and delete this scheduled prize?')) remove.mutate();
                }}
              >
                <IconTrash className='mr-1.5 h-4 w-4' />
                {remove.isPending ? 'Removing…' : 'Delete'}
              </Button>
              {valid && dirty && <span className='text-xs text-amber-500'>Unsaved changes</span>}
            </>
          )}
          {!editable && prize.status !== 'completed' && (
            <span className='text-muted-foreground text-xs'>This draw is {prize.status} and can no longer be edited.</span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function NewCard({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const qc = useQueryClient();
  const [draft, setDraft] = React.useState<Draft>(emptyDraft());
  const valid = isDraftValid(draft);

  const create = useMutation({
    mutationFn: () => createPrize(draft),
    onSuccess: () => {
      toast.success('Prize scheduled');
      qc.invalidateQueries({ queryKey: ['prize-draws'] });
      onDone();
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : 'Could not schedule')
  });

  return (
    <Card className='border-primary/40 border-dashed'>
      <CardHeader className='pb-3'>
        <CardTitle className='text-base'>New prize draw</CardTitle>
      </CardHeader>
      <CardContent>
        <PrizeFields draft={draft} setDraft={setDraft} disabled={create.isPending} />
        <div className='mt-5 flex flex-wrap items-center gap-3'>
          <Button size='sm' onClick={() => create.mutate()} disabled={!valid || create.isPending}>
            <IconPlus className='mr-1.5 h-4 w-4' />
            {create.isPending ? 'Scheduling…' : 'Schedule prize'}
          </Button>
          <Button size='sm' variant='ghost' onClick={onCancel} disabled={create.isPending}>
            Cancel
          </Button>
          {!valid && <span className='text-muted-foreground text-xs'>A prize title is required.</span>}
        </div>
      </CardContent>
    </Card>
  );
}

export function PrizesEditor() {
  const [adding, setAdding] = React.useState(false);

  const query = useQuery({
    queryKey: ['prize-draws'],
    queryFn: async (): Promise<PrizeRow[]> => {
      const res = await fetch('/api/prize-draws/prizes', { cache: 'no-store' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || `Failed to load prizes (${res.status})`);
      return (json.data?.prizes ?? []) as PrizeRow[];
    }
  });

  if (query.isLoading) {
    return (
      <div className='flex flex-col gap-4'>
        {Array.from({ length: 2 }).map((_, i) => (
          <Skeleton key={i} className='h-[220px] w-full rounded-lg' />
        ))}
      </div>
    );
  }

  if (query.isError) {
    return (
      <Alert variant='destructive'>
        <IconAlertTriangle className='h-4 w-4' />
        <AlertTitle>Couldn&apos;t load prizes</AlertTitle>
        <AlertDescription className='flex flex-col items-start gap-3'>
          <span>{query.error instanceof Error ? query.error.message : 'Unknown error'}</span>
          <Button size='sm' variant='outline' onClick={() => query.refetch()}>
            <IconRefresh className='mr-1.5 h-4 w-4' /> Retry
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  const prizes = query.data ?? [];
  const scheduled = prizes
    .filter((p) => p.status === 'scheduled')
    .sort((a, b) => a.draw_time.localeCompare(b.draw_time));
  const past = prizes.filter((p) => p.status !== 'scheduled').sort((a, b) => b.draw_time.localeCompare(a.draw_time));

  return (
    <div className='flex flex-col gap-4'>
      <div className='flex items-center justify-between'>
        <p className='text-muted-foreground text-sm'>
          Upcoming draws, sorted by when they fire. Each one is drawn automatically at its own date &amp; time — schedule as many as you like.
        </p>
        {!adding && (
          <Button size='sm' onClick={() => setAdding(true)}>
            <IconPlus className='mr-1.5 h-4 w-4' /> Schedule
          </Button>
        )}
      </div>

      {adding && <NewCard onDone={() => setAdding(false)} onCancel={() => setAdding(false)} />}

      {scheduled.length === 0 && !adding ? (
        <Alert>
          <IconGift className='h-4 w-4' />
          <AlertTitle>No upcoming prizes</AlertTitle>
          <AlertDescription>Schedule a prize and pick the exact date &amp; time it should draw.</AlertDescription>
        </Alert>
      ) : (
        scheduled.map((p, i) => <ExistingCard key={p.id} prize={p} position={i} />)
      )}

      {past.length > 0 && (
        <>
          <p className='text-muted-foreground mt-2 text-xs font-medium tracking-wide uppercase'>Past draws</p>
          {past.map((p) => (
            <ExistingCard key={p.id} prize={p} />
          ))}
        </>
      )}
    </div>
  );
}
