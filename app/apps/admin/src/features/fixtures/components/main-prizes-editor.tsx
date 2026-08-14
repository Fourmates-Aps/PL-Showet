'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { IconAlertTriangle, IconDeviceFloppy, IconExternalLink, IconPlus, IconRefresh, IconTrash } from '@tabler/icons-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import ImageUploader from '@/components/ui/image-uploader';
import type { MainPrize, MainPrizesResponse } from '@/app/api/fixtures/main-prizes/route';

type Draft = { rank: string; name: string; price: string; image: string; link: string };

const toDraft = (p: MainPrize): Draft => ({
  rank: String(p.rank ?? ''),
  name: p.name ?? '',
  price: p.price ?? '',
  image: p.image ?? '',
  link: p.link ?? ''
});

const isValidUrl = (v: string) => {
  if (!v.trim()) return true;
  try {
    const u = new URL(v.trim());
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
};

async function savePrize(id: string, draft: Draft) {
  const res = await fetch('/api/fixtures/main-prizes', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id,
      rank: Number(draft.rank) || 0,
      name: draft.name,
      price: draft.price,
      image: draft.image || null,
      link: draft.link || null
    })
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error || `Save failed (${res.status})`);
  return json;
}

async function deletePrize(id: string) {
  const res = await fetch(`/api/fixtures/main-prizes?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error || `Delete failed (${res.status})`);
  return json;
}

async function addPrize() {
  const res = await fetch('/api/fixtures/main-prizes', { method: 'POST' });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error || `Add failed (${res.status})`);
  return json;
}

function PrizeCard({ prize }: { prize: MainPrize }) {
  const qc = useQueryClient();
  const [draft, setDraft] = React.useState<Draft>(toDraft(prize));

  React.useEffect(() => {
    setDraft(toDraft(prize));
  }, [prize.rank, prize.name, prize.price, prize.image, prize.link]);

  const dirty =
    draft.rank !== String(prize.rank ?? '') ||
    draft.name !== (prize.name ?? '') ||
    draft.price !== (prize.price ?? '') ||
    draft.image !== (prize.image ?? '') ||
    draft.link !== (prize.link ?? '');

  const linkInvalid = !isValidUrl(draft.link);
  const canSave = draft.name.trim().length > 0 && !linkInvalid && dirty;

  const save = useMutation({
    mutationFn: () => savePrize(prize.id, draft),
    onSuccess: () => {
      toast.success('Prize saved');
      qc.invalidateQueries({ queryKey: ['fixtures-main-prizes'] });
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : 'Could not save prize')
  });

  const remove = useMutation({
    mutationFn: () => deletePrize(prize.id),
    onSuccess: () => {
      toast.success('Prize removed');
      qc.invalidateQueries({ queryKey: ['fixtures-main-prizes'] });
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : 'Could not remove prize')
  });

  const set = (k: keyof Draft) => (e: React.ChangeEvent<HTMLInputElement>) => setDraft((d) => ({ ...d, [k]: e.target.value }));
  const busy = save.isPending || remove.isPending;

  return (
    <Card>
      <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-3'>
        <CardTitle className='text-base'>{prize.rank}. plads{prize.name ? ` — ${prize.name}` : ''}</CardTitle>
        <Button
          size='sm'
          variant='outline'
          className='text-red-500 hover:text-red-500'
          disabled={busy}
          onClick={() => {
            if (window.confirm(`Remove the ${prize.rank}. place prize?`)) remove.mutate();
          }}
        >
          <IconTrash className='mr-1.5 h-4 w-4' />
          {remove.isPending ? 'Removing…' : 'Remove'}
        </Button>
      </CardHeader>
      <CardContent>
        <div className='grid gap-6 md:grid-cols-2'>
          <div className='flex flex-col gap-4'>
            <div className='grid grid-cols-[80px_1fr] gap-3'>
              <div className='grid gap-1.5'>
                <Label htmlFor={`rank-${prize.id}`}>Rank</Label>
                <Input id={`rank-${prize.id}`} type='number' value={draft.rank} onChange={set('rank')} />
              </div>
              <div className='grid gap-1.5'>
                <Label htmlFor={`name-${prize.id}`}>
                  Prize name <span className='text-destructive'>*</span>
                </Label>
                <Input id={`name-${prize.id}`} value={draft.name} onChange={set('name')} placeholder='e.g. Cepter 55" TV' aria-invalid={draft.name.trim().length === 0} />
              </div>
            </div>
            <div className='grid gap-1.5'>
              <Label htmlFor={`price-${prize.id}`}>Price / value</Label>
              <Input id={`price-${prize.id}`} value={draft.price} onChange={set('price')} placeholder='e.g. 5.499 kr.' />
            </div>
            <div className='grid gap-1.5'>
              <Label htmlFor={`link-${prize.id}`}>Product link</Label>
              <Input id={`link-${prize.id}`} value={draft.link} onChange={set('link')} placeholder='https://power.dk/…' aria-invalid={linkInvalid} />
              {linkInvalid && <p className='text-destructive text-xs'>Enter a valid http(s) URL.</p>}
              {draft.link && !linkInvalid && (
                <a href={draft.link} target='_blank' rel='noreferrer' className='text-muted-foreground hover:text-foreground inline-flex w-fit items-center gap-1 text-xs'>
                  Open link <IconExternalLink className='h-3 w-3' />
                </a>
              )}
            </div>
          </div>

          <div className='grid gap-1.5'>
            <Label>Prize image</Label>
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
          {draft.name.trim().length === 0 && <span className='text-muted-foreground text-xs'>A prize name is required to save.</span>}
          {dirty && draft.name.trim().length > 0 && !linkInvalid && <span className='text-xs text-amber-500'>Unsaved changes</span>}
        </div>
      </CardContent>
    </Card>
  );
}

export function MainPrizesEditor() {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ['fixtures-main-prizes'],
    queryFn: async (): Promise<MainPrizesResponse> => {
      const res = await fetch('/api/fixtures/main-prizes', { cache: 'no-store' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || `Failed to load prizes (${res.status})`);
      return json.data as MainPrizesResponse;
    }
  });

  const add = useMutation({
    mutationFn: addPrize,
    onSuccess: () => {
      toast.success('Prize added');
      qc.invalidateQueries({ queryKey: ['fixtures-main-prizes'] });
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : 'Could not add prize')
  });

  if (query.isLoading) {
    return (
      <div className='flex flex-col gap-4'>
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className='h-[240px] w-full rounded-lg' />
        ))}
      </div>
    );
  }

  if (query.isError) {
    return (
      <Alert variant='destructive'>
        <IconAlertTriangle className='h-4 w-4' />
        <AlertTitle>Couldn&apos;t load main prizes</AlertTitle>
        <AlertDescription className='flex flex-col items-start gap-3'>
          <span>{query.error instanceof Error ? query.error.message : 'Unknown error'}</span>
          <span className='text-muted-foreground text-xs'>
            If this mentions a missing table, apply the <code>fixtures_main_prizes</code> migration first (<code>npx supabase db push</code>).
          </span>
          <Button size='sm' variant='outline' onClick={() => query.refetch()}>
            <IconRefresh className='mr-1.5 h-4 w-4' /> Retry
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  const prizes = query.data?.prizes ?? [];

  return (
    <div className='flex flex-col gap-4'>
      <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
        <p className='text-muted-foreground max-w-xl text-sm'>
          The main season prizes shown on the app&apos;s Fixtures <em>Præmier</em> tab (the podium: 1st, 2nd, 3rd …). Edit name, price, image and product link. Lower rank shows first.
        </p>
        <Button className='shrink-0' onClick={() => add.mutate()} disabled={add.isPending}>
          <IconPlus className='mr-1.5 h-4 w-4' /> {add.isPending ? 'Adding…' : 'Add prize'}
        </Button>
      </div>

      {prizes.length === 0 ? (
        <p className='text-muted-foreground text-sm'>No main prizes yet — add your first one.</p>
      ) : (
        prizes.map((p) => <PrizeCard key={p.id} prize={p} />)
      )}
    </div>
  );
}
