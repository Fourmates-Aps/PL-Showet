'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  IconAlertTriangle,
  IconDeviceFloppy,
  IconEye,
  IconEyeOff,
  IconPlus,
  IconRefresh,
  IconRosetteDiscountCheck,
  IconTrash
} from '@tabler/icons-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn } from '@/lib/utils';
import type { WheelSegment } from '@/app/api/wheel/segments/route';

const PRESET_COLORS = ['#8B1E2D', '#2D7D46', '#2952A3', '#B8860B', '#5B2A86', '#0E7490', '#F2C94C', '#3A3A44'];

type Draft = {
  label: string;
  is_win: boolean;
  color: string;
  weight: string;
  sort_order: string;
  active: boolean;
};

const toDraft = (s: WheelSegment): Draft => ({
  label: s.label ?? '',
  is_win: s.is_win ?? false,
  color: s.color ?? '',
  weight: String(s.weight ?? 1),
  sort_order: String(s.sort_order ?? 0),
  active: s.active ?? true
});

const emptyDraft = (sortOrder: number): Draft => ({
  label: '',
  is_win: false,
  color: '',
  weight: '10',
  sort_order: String(sortOrder),
  active: true
});

const draftToBody = (d: Draft) => ({
  label: d.label.trim(),
  is_win: d.is_win,
  color: d.color.trim() || null,
  weight: Number.isFinite(parseInt(d.weight, 10)) && parseInt(d.weight, 10) > 0 ? parseInt(d.weight, 10) : 1,
  sort_order: Number.isFinite(parseInt(d.sort_order, 10)) ? parseInt(d.sort_order, 10) : 0,
  active: d.active
});

async function createSegment(d: Draft) {
  const res = await fetch('/api/wheel/segments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(draftToBody(d))
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error || `Create failed (${res.status})`);
  return json;
}

async function updateSegment(id: string, d: Draft) {
  const res = await fetch('/api/wheel/segments', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, ...draftToBody(d) })
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error || `Save failed (${res.status})`);
  return json;
}

async function deleteSegment(id: string) {
  const res = await fetch(`/api/wheel/segments?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error || `Delete failed (${res.status})`);
  return json;
}

function SegmentFields({
  draft,
  setDraft,
  disabled,
  oddsPct
}: {
  draft: Draft;
  setDraft: React.Dispatch<React.SetStateAction<Draft>>;
  disabled: boolean;
  oddsPct: number | null;
}) {
  const swatch = draft.color || '#3A3A44';
  return (
    <div className='grid gap-6 md:grid-cols-2'>
      <div className='flex flex-col gap-4'>
        <div className='grid gap-1.5'>
          <Label>
            Label <span className='text-destructive'>*</span>
          </Label>
          <Input
            value={draft.label}
            onChange={(e) => setDraft((d) => ({ ...d, label: e.target.value }))}
            placeholder='e.g. 10% i PL Shoppen or Prøv igen'
            aria-invalid={draft.label.trim().length === 0}
            disabled={disabled}
          />
        </div>

        <div className='grid gap-1.5'>
          <Label>Type</Label>
          <ToggleGroup
            type='single'
            value={draft.is_win ? 'win' : 'lose'}
            onValueChange={(v) => v && setDraft((d) => ({ ...d, is_win: v === 'win' }))}
            variant='outline'
            size='sm'
            className='justify-start'
            disabled={disabled}
          >
            <ToggleGroupItem value='win'>Prize (win)</ToggleGroupItem>
            <ToggleGroupItem value='lose'>Try again</ToggleGroupItem>
          </ToggleGroup>
        </div>

        <div className='flex items-end gap-6'>
          <div className='grid gap-1.5'>
            <Label>Weight (odds)</Label>
            <Input
              type='number'
              min={1}
              value={draft.weight}
              onChange={(e) => setDraft((d) => ({ ...d, weight: e.target.value }))}
              className='w-24'
              disabled={disabled}
            />
          </div>
          {oddsPct !== null && (
            <p className='text-muted-foreground pb-2 text-xs'>
              ≈ <span className='text-foreground font-medium'>{oddsPct.toFixed(1)}%</span> chance
            </p>
          )}
          <div className='grid gap-1.5'>
            <Label>Order</Label>
            <Input
              type='number'
              value={draft.sort_order}
              onChange={(e) => setDraft((d) => ({ ...d, sort_order: e.target.value }))}
              className='w-20'
              disabled={disabled}
            />
          </div>
        </div>

        <div className='grid gap-1.5'>
          <Label>Visible on wheel</Label>
          <div className='flex h-9 items-center gap-2'>
            <Switch
              checked={draft.active}
              onCheckedChange={(v) => setDraft((d) => ({ ...d, active: v }))}
              disabled={disabled}
            />
            <span className='text-muted-foreground text-xs'>{draft.active ? 'Active' : 'Hidden'}</span>
          </div>
        </div>
      </div>

      {/* Colour */}
      <div className='flex flex-col gap-3'>
        <Label>Segment colour</Label>
        <div className='flex items-center gap-3'>
          <span className='size-9 shrink-0 rounded-md border' style={{ backgroundColor: swatch }} />
          <Input
            value={draft.color}
            onChange={(e) => setDraft((d) => ({ ...d, color: e.target.value }))}
            placeholder='#8B1E2D (blank = auto)'
            disabled={disabled}
            className='max-w-40'
          />
        </div>
        <div className='flex flex-wrap gap-2'>
          {PRESET_COLORS.map((c) => (
            <button
              key={c}
              type='button'
              disabled={disabled}
              onClick={() => setDraft((d) => ({ ...d, color: c }))}
              className={cn(
                'size-7 rounded-md border transition',
                draft.color.toLowerCase() === c.toLowerCase() ? 'ring-primary ring-2 ring-offset-1' : 'opacity-80 hover:opacity-100'
              )}
              style={{ backgroundColor: c }}
              aria-label={`Use ${c}`}
            />
          ))}
        </div>
        <p className='text-muted-foreground text-xs'>Leave blank to auto-assign a colour from the palette.</p>
      </div>
    </div>
  );
}

function ExistingCard({ segment, totalWeight }: { segment: WheelSegment; totalWeight: number }) {
  const qc = useQueryClient();
  const [draft, setDraft] = React.useState<Draft>(toDraft(segment));

  React.useEffect(() => {
    setDraft(toDraft(segment));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [segment.label, segment.is_win, segment.color, segment.weight, segment.sort_order, segment.active]);

  const dirty = JSON.stringify(draft) !== JSON.stringify(toDraft(segment));
  const valid = draft.label.trim().length > 0;
  const w = parseInt(draft.weight, 10);
  const oddsPct = draft.active && totalWeight > 0 && Number.isFinite(w) ? (w / totalWeight) * 100 : null;

  const save = useMutation({
    mutationFn: () => updateSegment(segment.id, draft),
    onSuccess: () => {
      toast.success('Segment saved');
      qc.invalidateQueries({ queryKey: ['wheel-segments'] });
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : 'Could not save')
  });

  const remove = useMutation({
    mutationFn: () => deleteSegment(segment.id),
    onSuccess: () => {
      toast.success('Segment removed');
      qc.invalidateQueries({ queryKey: ['wheel-segments'] });
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : 'Could not remove')
  });

  const busy = save.isPending || remove.isPending;

  return (
    <Card>
      <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-3'>
        <CardTitle className='flex items-center gap-2 text-base'>
          <span className='size-3 rounded-full border' style={{ backgroundColor: segment.color || '#3A3A44' }} />
          {segment.label || 'Untitled'}
          {segment.is_win && (
            <Badge variant='secondary' className='gap-1'>
              <IconRosetteDiscountCheck className='h-3 w-3' /> Prize
            </Badge>
          )}
        </CardTitle>
        {segment.active ? (
          <Badge variant='secondary' className='gap-1'>
            <IconEye className='h-3 w-3' /> On wheel
          </Badge>
        ) : (
          <Badge variant='outline' className='text-muted-foreground gap-1'>
            <IconEyeOff className='h-3 w-3' /> Hidden
          </Badge>
        )}
      </CardHeader>
      <CardContent>
        <SegmentFields draft={draft} setDraft={setDraft} disabled={busy} oddsPct={oddsPct} />
        <div className='mt-5 flex flex-wrap items-center gap-3'>
          <Button size='sm' onClick={() => save.mutate()} disabled={!valid || !dirty || busy}>
            <IconDeviceFloppy className='mr-1.5 h-4 w-4' />
            {save.isPending ? 'Saving…' : 'Save'}
          </Button>
          <Button
            size='sm'
            variant='outline'
            disabled={busy}
            onClick={() => {
              if (window.confirm(`Remove “${segment.label}”?`)) remove.mutate();
            }}
          >
            <IconTrash className='mr-1.5 h-4 w-4' />
            {remove.isPending ? 'Removing…' : 'Remove'}
          </Button>
          {!valid && <span className='text-muted-foreground text-xs'>A label is required.</span>}
          {valid && dirty && <span className='text-xs text-amber-500'>Unsaved changes</span>}
        </div>
      </CardContent>
    </Card>
  );
}

function NewCard({ initialOrder, onDone, onCancel }: { initialOrder: number; onDone: () => void; onCancel: () => void }) {
  const qc = useQueryClient();
  const [draft, setDraft] = React.useState<Draft>(emptyDraft(initialOrder));
  const valid = draft.label.trim().length > 0;

  const create = useMutation({
    mutationFn: () => createSegment(draft),
    onSuccess: () => {
      toast.success('Segment added');
      qc.invalidateQueries({ queryKey: ['wheel-segments'] });
      onDone();
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : 'Could not add')
  });

  return (
    <Card className='border-primary/40 border-dashed'>
      <CardHeader className='pb-3'>
        <CardTitle className='text-base'>New segment</CardTitle>
      </CardHeader>
      <CardContent>
        <SegmentFields draft={draft} setDraft={setDraft} disabled={create.isPending} oddsPct={null} />
        <div className='mt-5 flex flex-wrap items-center gap-3'>
          <Button size='sm' onClick={() => create.mutate()} disabled={!valid || create.isPending}>
            <IconPlus className='mr-1.5 h-4 w-4' />
            {create.isPending ? 'Adding…' : 'Add segment'}
          </Button>
          <Button size='sm' variant='ghost' onClick={onCancel} disabled={create.isPending}>
            Cancel
          </Button>
          {!valid && <span className='text-muted-foreground text-xs'>A label is required.</span>}
        </div>
      </CardContent>
    </Card>
  );
}

export function WheelEditor() {
  const [adding, setAdding] = React.useState(false);

  const query = useQuery({
    queryKey: ['wheel-segments'],
    queryFn: async (): Promise<WheelSegment[]> => {
      const res = await fetch('/api/wheel/segments', { cache: 'no-store' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || `Failed to load segments (${res.status})`);
      return (json.data?.segments ?? []) as WheelSegment[];
    }
  });

  if (query.isLoading) {
    return (
      <div className='flex flex-col gap-4'>
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className='h-[260px] w-full rounded-lg' />
        ))}
      </div>
    );
  }

  if (query.isError) {
    return (
      <Alert variant='destructive'>
        <IconAlertTriangle className='h-4 w-4' />
        <AlertTitle>Couldn&apos;t load the wheel</AlertTitle>
        <AlertDescription className='flex flex-col items-start gap-3'>
          <span>{query.error instanceof Error ? query.error.message : 'Unknown error'}</span>
          <Button size='sm' variant='outline' onClick={() => query.refetch()}>
            <IconRefresh className='mr-1.5 h-4 w-4' /> Retry
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  const segments = query.data ?? [];
  const totalWeight = segments.filter((s) => s.active).reduce((sum, s) => sum + (s.weight > 0 ? s.weight : 0), 0);
  const nextOrder = segments.length ? Math.max(...segments.map((s) => s.sort_order ?? 0)) + 1 : 0;

  return (
    <div className='flex flex-col gap-4'>
      <div className='flex items-center justify-between'>
        <p className='text-muted-foreground text-sm'>
          Segments shown on the app&apos;s <span className='text-foreground font-medium'>Lykkehjul</span>. Odds are each
          segment&apos;s weight ÷ the total weight of active segments.
        </p>
        {!adding && (
          <Button size='sm' onClick={() => setAdding(true)}>
            <IconPlus className='mr-1.5 h-4 w-4' /> Add
          </Button>
        )}
      </div>

      {adding && <NewCard initialOrder={nextOrder} onDone={() => setAdding(false)} onCancel={() => setAdding(false)} />}

      {segments.length === 0 && !adding ? (
        <Alert>
          <IconRosetteDiscountCheck className='h-4 w-4' />
          <AlertTitle>No segments yet</AlertTitle>
          <AlertDescription>Add a few segments — mix “Try again” with the odd prize — to build the wheel.</AlertDescription>
        </Alert>
      ) : (
        segments.map((s) => <ExistingCard key={s.id} segment={s} totalWeight={totalWeight} />)
      )}
    </div>
  );
}
