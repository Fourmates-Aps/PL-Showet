'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  IconAlertTriangle,
  IconDeviceFloppy,
  IconExternalLink,
  IconGift,
  IconRefresh,
  IconTrash
} from '@tabler/icons-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import ImageUploader from '@/components/ui/image-uploader';
import type { PrizesResponse, RoundPrize } from '@/app/api/fixtures/prizes/route';

type Draft = { name: string; price: string; image: string; link: string };

const toDraft = (r: RoundPrize): Draft => ({
  name: r.name ?? '',
  price: r.price ?? '',
  image: r.image ?? '',
  link: r.link ?? ''
});

const isValidUrl = (v: string) => {
  if (!v.trim()) return true; // empty is allowed
  try {
    const u = new URL(v.trim());
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
};

async function savePrize(seasonId: string, roundNumber: number, draft: Draft) {
  const res = await fetch('/api/fixtures/prizes', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ seasonId, roundNumber, ...draft })
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error || `Save failed (${res.status})`);
  return json;
}

async function deletePrize(seasonId: string, roundNumber: number) {
  const res = await fetch(
    `/api/fixtures/prizes?seasonId=${encodeURIComponent(seasonId)}&roundNumber=${roundNumber}`,
    { method: 'DELETE' }
  );
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error || `Delete failed (${res.status})`);
  return json;
}

function RoundCard({ round, seasonId }: { round: RoundPrize; seasonId: string }) {
  const qc = useQueryClient();
  const [draft, setDraft] = React.useState<Draft>(toDraft(round));

  React.useEffect(() => {
    setDraft(toDraft(round));
  }, [round.name, round.price, round.image, round.link]);

  const hasSavedPrize = !!round.name;
  const dirty =
    draft.name !== (round.name ?? '') ||
    draft.price !== (round.price ?? '') ||
    draft.image !== (round.image ?? '') ||
    draft.link !== (round.link ?? '');

  const linkInvalid = !isValidUrl(draft.link);
  const canSave = draft.name.trim().length > 0 && !linkInvalid && dirty;

  const save = useMutation({
    mutationFn: () => savePrize(seasonId, round.roundNumber, draft),
    onSuccess: () => {
      toast.success(`Round ${round.roundNumber} prize saved`);
      qc.invalidateQueries({ queryKey: ['fixtures-prizes'] });
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : 'Could not save prize')
  });

  const remove = useMutation({
    mutationFn: () => deletePrize(seasonId, round.roundNumber),
    onSuccess: () => {
      toast.success(`Round ${round.roundNumber} prize removed`);
      qc.invalidateQueries({ queryKey: ['fixtures-prizes'] });
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : 'Could not remove prize')
  });

  const set = (k: keyof Draft) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setDraft((d) => ({ ...d, [k]: e.target.value }));

  const busy = save.isPending || remove.isPending;

  return (
    <Card>
      <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-3'>
        <CardTitle className='text-base'>Round {round.roundNumber}</CardTitle>
        {hasSavedPrize ? (
          <Badge variant='secondary'>Prize set</Badge>
        ) : (
          <Badge variant='outline' className='text-muted-foreground'>No prize</Badge>
        )}
      </CardHeader>
      <CardContent>
        <div className='grid gap-6 md:grid-cols-2'>
          {/* Fields */}
          <div className='flex flex-col gap-4'>
            <div className='grid gap-1.5'>
              <Label htmlFor={`name-${round.roundNumber}`}>
                Prize name <span className='text-destructive'>*</span>
              </Label>
              <Input
                id={`name-${round.roundNumber}`}
                value={draft.name}
                onChange={set('name')}
                placeholder='e.g. PlayStation 5'
                aria-invalid={draft.name.trim().length === 0}
              />
            </div>
            <div className='grid gap-1.5'>
              <Label htmlFor={`price-${round.roundNumber}`}>Price / value</Label>
              <Input id={`price-${round.roundNumber}`} value={draft.price} onChange={set('price')} placeholder='e.g. 4.999 kr.' />
            </div>
            <div className='grid gap-1.5'>
              <Label htmlFor={`link-${round.roundNumber}`}>Product link</Label>
              <Input
                id={`link-${round.roundNumber}`}
                value={draft.link}
                onChange={set('link')}
                placeholder='https://power.dk/…'
                aria-invalid={linkInvalid}
              />
              {linkInvalid && <p className='text-destructive text-xs'>Enter a valid http(s) URL.</p>}
              {draft.link && !linkInvalid && (
                <a
                  href={draft.link}
                  target='_blank'
                  rel='noreferrer'
                  className='text-muted-foreground hover:text-foreground inline-flex w-fit items-center gap-1 text-xs'
                >
                  Open link <IconExternalLink className='h-3 w-3' />
                </a>
              )}
            </div>
          </div>

          {/* Image upload */}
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

          {hasSavedPrize && (
            <Button
              size='sm'
              variant='outline'
              disabled={busy}
              onClick={() => {
                if (window.confirm(`Remove the prize for round ${round.roundNumber}?`)) remove.mutate();
              }}
            >
              <IconTrash className='mr-1.5 h-4 w-4' />
              {remove.isPending ? 'Removing…' : 'Remove'}
            </Button>
          )}

          {draft.name.trim().length === 0 && (
            <span className='text-muted-foreground text-xs'>A prize name is required to save.</span>
          )}
          {dirty && draft.name.trim().length > 0 && !linkInvalid && (
            <span className='text-xs text-amber-500'>Unsaved changes</span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export function PrizesEditor() {
  const query = useQuery({
    queryKey: ['fixtures-prizes'],
    queryFn: async (): Promise<PrizesResponse> => {
      const res = await fetch('/api/fixtures/prizes', { cache: 'no-store' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || `Failed to load prizes (${res.status})`);
      return json.data as PrizesResponse;
    }
  });

  if (query.isLoading) {
    return (
      <div className='flex flex-col gap-4'>
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className='h-[240px] w-full rounded-lg' />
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

  const data = query.data;
  if (!data?.seasonId) {
    return (
      <Alert>
        <IconGift className='h-4 w-4' />
        <AlertTitle>No active season</AlertTitle>
        <AlertDescription>Mark a season as active to manage its round prizes.</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className='flex flex-col gap-4'>
      <p className='text-muted-foreground text-sm'>
        Active season: <span className='text-foreground font-medium'>{data.seasonName ?? '—'}</span> — set the prize players see for each round. Upload an image or leave it empty.
      </p>
      {data.rounds.length === 0 ? (
        <Alert>
          <IconGift className='h-4 w-4' />
          <AlertTitle>No rounds yet</AlertTitle>
          <AlertDescription>This season has no rounds to attach prizes to.</AlertDescription>
        </Alert>
      ) : (
        data.rounds.map((r) => <RoundCard key={r.roundNumber} round={r} seasonId={data.seasonId!} />)
      )}
    </div>
  );
}
