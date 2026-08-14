'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { IconAlertTriangle, IconRefresh } from '@tabler/icons-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import ImageUploader from '@/components/ui/image-uploader';
import type { TravelBackground, TravelBackgroundsResponse } from '@/app/api/rejser/club-backgrounds/route';

async function saveBackground(club: string, image: string | null) {
  const res = await fetch('/api/rejser/club-backgrounds', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ club, image })
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error || `Save failed (${res.status})`);
  return json;
}

function ClubCard({ item }: { item: TravelBackground }) {
  const qc = useQueryClient();

  const mutation = useMutation({
    mutationFn: (image: string | null) => saveBackground(item.club, image),
    onSuccess: (_data, image) => {
      toast.success(image ? `${item.name} Rejser background updated` : `${item.name} Rejser background removed`);
      qc.invalidateQueries({ queryKey: ['travel-backgrounds'] });
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : 'Could not save background')
  });

  return (
    <Card>
      <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-3'>
        <CardTitle className='text-base'>
          {item.name} <span className='text-muted-foreground text-xs'>({item.club})</span>
        </CardTitle>
        {item.image ? (
          <span className='text-xs text-emerald-500'>Set</span>
        ) : (
          <span className='text-muted-foreground/60 text-xs'>Default</span>
        )}
      </CardHeader>
      <CardContent>
        <ImageUploader
          value={item.image ?? ''}
          onChange={(url) => mutation.mutate(url)}
          onClear={() => mutation.mutate(null)}
          disabled={mutation.isPending}
        />
      </CardContent>
    </Card>
  );
}

export function TravelBackgroundsEditor() {
  const query = useQuery({
    queryKey: ['travel-backgrounds'],
    queryFn: async (): Promise<TravelBackgroundsResponse> => {
      const res = await fetch('/api/rejser/club-backgrounds', { cache: 'no-store' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || `Failed to load (${res.status})`);
      return json.data as TravelBackgroundsResponse;
    }
  });

  if (query.isLoading) {
    return (
      <div className='grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3'>
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className='h-[260px] w-full rounded-lg' />
        ))}
      </div>
    );
  }

  if (query.isError) {
    return (
      <Alert variant='destructive'>
        <IconAlertTriangle className='h-4 w-4' />
        <AlertTitle>Couldn&apos;t load Rejser backgrounds</AlertTitle>
        <AlertDescription className='flex flex-col items-start gap-3'>
          <span>{query.error instanceof Error ? query.error.message : 'Unknown error'}</span>
          <span className='text-muted-foreground text-xs'>
            If this says the table is missing, apply the <code>travel_club_backgrounds</code> migration first (<code>npx supabase db push</code>).
          </span>
          <Button size='sm' variant='outline' onClick={() => query.refetch()}>
            <IconRefresh className='mr-1.5 h-4 w-4' /> Retry
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className='flex flex-col gap-4'>
      <p className='text-muted-foreground text-sm'>
        Upload a background image per club — it appears behind that team&apos;s trip cards on the Rejser page (public + members). This is a
        wide banner header, so use a landscape image (roughly 3:1); it&apos;s separate from the membership-card background. Clubs without an
        image use a team-tinted gradient.
      </p>
      <div className='grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3'>
        {query.data?.clubs.map((c) => <ClubCard key={c.club} item={c} />)}
      </div>
    </div>
  );
}
