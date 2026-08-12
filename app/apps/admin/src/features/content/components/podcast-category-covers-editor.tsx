'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { IconAlertTriangle, IconRefresh } from '@tabler/icons-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import ImageUploader from '@/components/ui/image-uploader';
import type {
  PodcastCategoryCover,
  PodcastCategoryCoversResponse
} from '@/app/api/content/podcast-categories/route';

async function saveCover(category: string, image: string | null) {
  const res = await fetch('/api/content/podcast-categories', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ category, image })
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error || `Save failed (${res.status})`);
  return json;
}

function CategoryCard({ item }: { item: PodcastCategoryCover }) {
  const qc = useQueryClient();

  const mutation = useMutation({
    mutationFn: (image: string | null) => saveCover(item.category, image),
    onSuccess: (_data, image) => {
      toast.success(image ? `${item.label} cover updated` : `${item.label} cover removed`);
      qc.invalidateQueries({ queryKey: ['podcast-category-covers'] });
    },
    onError: (e: unknown) =>
      toast.error(e instanceof Error ? e.message : 'Could not save cover')
  });

  return (
    <Card>
      <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-3'>
        <CardTitle className='text-base'>{item.label}</CardTitle>
        {item.image ? (
          <span className='text-xs text-emerald-500'>Custom</span>
        ) : (
          <span className='text-muted-foreground/60 text-xs'>Auto</span>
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

export function PodcastCategoryCoversEditor() {
  const query = useQuery({
    queryKey: ['podcast-category-covers'],
    queryFn: async (): Promise<PodcastCategoryCoversResponse> => {
      const res = await fetch('/api/content/podcast-categories', { cache: 'no-store' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || `Failed to load (${res.status})`);
      return json.data as PodcastCategoryCoversResponse;
    }
  });

  if (query.isLoading) {
    return (
      <div className='grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3'>
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className='h-[260px] w-full rounded-lg' />
        ))}
      </div>
    );
  }

  if (query.isError) {
    return (
      <Alert variant='destructive'>
        <IconAlertTriangle className='h-4 w-4' />
        <AlertTitle>Couldn&apos;t load podcast categories</AlertTitle>
        <AlertDescription className='flex flex-col items-start gap-3'>
          <span>{query.error instanceof Error ? query.error.message : 'Unknown error'}</span>
          <span className='text-muted-foreground text-xs'>
            If this says the table is missing, apply the{' '}
            <code>podcast_category_covers</code> migration first (
            <code>npx supabase db push</code>).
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
        Upload a cover image for each podcast category — it appears on the category tile in the
        app&apos;s Podcasts page. Categories marked <em>Auto</em> fall back to the first
        episode&apos;s artwork.
      </p>
      <div className='grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3'>
        {query.data?.categories.map((c) => (
          <CategoryCard key={c.category} item={c} />
        ))}
      </div>
    </div>
  );
}
