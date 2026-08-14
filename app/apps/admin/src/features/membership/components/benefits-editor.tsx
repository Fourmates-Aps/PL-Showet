'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  IconAlertTriangle,
  IconChevronDown,
  IconChevronUp,
  IconDeviceFloppy,
  IconPlus,
  IconRefresh,
  IconTrash
} from '@tabler/icons-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import ImageUploader from '@/components/ui/image-uploader';
import type { Benefit, BenefitsResponse } from '@/app/api/membership/benefits/route';

type Draft = { text: string; image: string; fit: 'cover' | 'contain' };

const toDraft = (b: Benefit): Draft => ({ text: b.text ?? '', image: b.image ?? '', fit: b.fit ?? 'cover' });

async function saveBenefit(id: string, draft: Draft) {
  const res = await fetch('/api/membership/benefits', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, text: draft.text, image: draft.image || null, fit: draft.fit })
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error || `Save failed (${res.status})`);
  return json;
}

async function deleteBenefit(id: string) {
  const res = await fetch(`/api/membership/benefits?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error || `Delete failed (${res.status})`);
  return json;
}

async function addBenefit() {
  const res = await fetch('/api/membership/benefits', { method: 'POST' });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error || `Add failed (${res.status})`);
  return json;
}

async function reorderBenefits(order: string[]) {
  const res = await fetch('/api/membership/benefits', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ order })
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error || `Reorder failed (${res.status})`);
  return json;
}

function BenefitCard({
  benefit,
  index,
  count,
  onMove,
  moving
}: {
  benefit: Benefit;
  index: number;
  count: number;
  onMove: (dir: -1 | 1) => void;
  moving: boolean;
}) {
  const qc = useQueryClient();
  const [draft, setDraft] = React.useState<Draft>(toDraft(benefit));

  React.useEffect(() => {
    setDraft(toDraft(benefit));
  }, [benefit.text, benefit.image, benefit.fit]);

  const dirty = draft.text !== (benefit.text ?? '') || draft.image !== (benefit.image ?? '') || draft.fit !== (benefit.fit ?? 'cover');
  const canSave = draft.text.trim().length > 0 && dirty;

  const save = useMutation({
    mutationFn: () => saveBenefit(benefit.id, draft),
    onSuccess: () => {
      toast.success('Benefit saved');
      qc.invalidateQueries({ queryKey: ['membership-benefits'] });
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : 'Could not save benefit')
  });

  const remove = useMutation({
    mutationFn: () => deleteBenefit(benefit.id),
    onSuccess: () => {
      toast.success('Benefit removed');
      qc.invalidateQueries({ queryKey: ['membership-benefits'] });
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : 'Could not remove benefit')
  });

  const busy = save.isPending || remove.isPending || moving;

  return (
    <Card>
      <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-3'>
        <CardTitle className='text-base'>
          {index + 1}. {benefit.text?.trim() ? benefit.text.slice(0, 48) : 'New benefit'}
        </CardTitle>
        <div className='flex items-center gap-1.5'>
          <Button size='icon' variant='outline' className='h-8 w-8' disabled={busy || index === 0} onClick={() => onMove(-1)} title='Move up'>
            <IconChevronUp className='h-4 w-4' />
          </Button>
          <Button
            size='icon'
            variant='outline'
            className='h-8 w-8'
            disabled={busy || index === count - 1}
            onClick={() => onMove(1)}
            title='Move down'
          >
            <IconChevronDown className='h-4 w-4' />
          </Button>
          <Button
            size='sm'
            variant='outline'
            className='text-red-500 hover:text-red-500'
            disabled={busy}
            onClick={() => {
              if (window.confirm('Remove this benefit?')) remove.mutate();
            }}
          >
            <IconTrash className='mr-1.5 h-4 w-4' />
            {remove.isPending ? 'Removing…' : 'Remove'}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className='grid gap-6 md:grid-cols-2'>
          <div className='flex flex-col gap-4'>
            <div className='grid gap-1.5'>
              <Label htmlFor={`text-${benefit.id}`}>
                Benefit text <span className='text-destructive'>*</span>
              </Label>
              <Textarea
                id={`text-${benefit.id}`}
                value={draft.text}
                onChange={(e) => setDraft((d) => ({ ...d, text: e.target.value }))}
                placeholder='e.g. Adgang til alt eksklusivt indhold – både på lyd & video.'
                rows={3}
                aria-invalid={draft.text.trim().length === 0}
              />
            </div>
            <div className='grid gap-1.5'>
              <Label>Image fit</Label>
              <Select value={draft.fit} onValueChange={(v) => setDraft((d) => ({ ...d, fit: v === 'contain' ? 'contain' : 'cover' }))}>
                <SelectTrigger className='w-full'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='cover'>Cover — fill the card (photos)</SelectItem>
                  <SelectItem value='contain'>Contain — show whole image (cut-outs / logos)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className='grid gap-1.5'>
            <Label>Picture</Label>
            <ImageUploader
              value={draft.image}
              onChange={(url) => setDraft((d) => ({ ...d, image: url }))}
              onClear={() => setDraft((d) => ({ ...d, image: '' }))}
              disabled={busy}
            />
          </div>
        </div>

        <div className='mt-5 flex flex-wrap items-center gap-3'>
          <Button size='sm' onClick={() => save.mutate()} disabled={!canSave || busy}>
            <IconDeviceFloppy className='mr-1.5 h-4 w-4' />
            {save.isPending ? 'Saving…' : 'Save'}
          </Button>
          {draft.text.trim().length === 0 && <span className='text-muted-foreground text-xs'>Benefit text is required to save.</span>}
          {dirty && draft.text.trim().length > 0 && <span className='text-xs text-amber-500'>Unsaved changes</span>}
        </div>
      </CardContent>
    </Card>
  );
}

export function BenefitsEditor() {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ['membership-benefits'],
    queryFn: async (): Promise<BenefitsResponse> => {
      const res = await fetch('/api/membership/benefits', { cache: 'no-store' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || `Failed to load benefits (${res.status})`);
      return json.data as BenefitsResponse;
    }
  });

  const add = useMutation({
    mutationFn: addBenefit,
    onSuccess: () => {
      toast.success('Benefit added');
      qc.invalidateQueries({ queryKey: ['membership-benefits'] });
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : 'Could not add benefit')
  });

  const reorder = useMutation({
    mutationFn: reorderBenefits,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['membership-benefits'] }),
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : 'Could not reorder')
  });

  if (query.isLoading) {
    return (
      <div className='flex flex-col gap-4'>
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className='h-[220px] w-full rounded-lg' />
        ))}
      </div>
    );
  }

  if (query.isError) {
    return (
      <Alert variant='destructive'>
        <IconAlertTriangle className='h-4 w-4' />
        <AlertTitle>Couldn&apos;t load benefits</AlertTitle>
        <AlertDescription className='flex flex-col items-start gap-3'>
          <span>{query.error instanceof Error ? query.error.message : 'Unknown error'}</span>
          <span className='text-muted-foreground text-xs'>
            If this mentions a missing table, apply the <code>membership_benefits</code> migration first (<code>npx supabase db push</code>).
          </span>
          <Button size='sm' variant='outline' onClick={() => query.refetch()}>
            <IconRefresh className='mr-1.5 h-4 w-4' /> Retry
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  const benefits = query.data?.benefits ?? [];

  const move = (index: number, dir: -1 | 1) => {
    const next = [...benefits];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    reorder.mutate(next.map((b) => b.id));
  };

  return (
    <div className='flex flex-col gap-4'>
      <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
        <p className='text-muted-foreground max-w-xl text-sm'>
          The membership benefit cards shown on the front page, the <em>Bliv medlem</em> page and <em>Om PL Showet</em>. Edit the text and
          picture, reorder with the arrows, or add a new one. Order here is the order shown in the app.
        </p>
        <Button className='shrink-0' onClick={() => add.mutate()} disabled={add.isPending}>
          <IconPlus className='mr-1.5 h-4 w-4' /> {add.isPending ? 'Adding…' : 'Add benefit'}
        </Button>
      </div>

      {benefits.length === 0 ? (
        <p className='text-muted-foreground text-sm'>No benefits yet — add your first one.</p>
      ) : (
        benefits.map((b, i) => (
          <BenefitCard key={b.id} benefit={b} index={i} count={benefits.length} moving={reorder.isPending} onMove={(dir) => move(i, dir)} />
        ))
      )}
    </div>
  );
}
