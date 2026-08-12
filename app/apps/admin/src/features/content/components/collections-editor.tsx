'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  IconAlertTriangle,
  IconPencil,
  IconPhoto,
  IconPlus,
  IconRefresh,
  IconStarFilled,
  IconTrash
} from '@tabler/icons-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/components/ui/alert-dialog';
import ImageUploader from '@/components/ui/image-uploader';
import type {
  PodcastCategory,
  PodcastCategoriesResponse
} from '@/app/api/content/collections/route';

interface Draft {
  id?: string;
  name: string;
  description: string;
  image: string;
  featured: boolean;
  sort_order: number;
}

const EMPTY_DRAFT: Draft = {
  name: '',
  description: '',
  image: '',
  featured: false,
  sort_order: 0
};

const toDraft = (c: PodcastCategory): Draft => ({
  id: c.id,
  name: c.name,
  description: c.description ?? '',
  image: c.image ?? '',
  featured: c.featured,
  sort_order: c.sort_order
});

async function saveCategory(draft: Draft) {
  const isEdit = !!draft.id;
  const res = await fetch('/api/content/collections', {
    method: isEdit ? 'PUT' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id: draft.id,
      name: draft.name,
      description: draft.description,
      image: draft.image || null,
      featured: draft.featured,
      sort_order: draft.sort_order
    })
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error || `Save failed (${res.status})`);
  return json;
}

async function deleteCategory(id: string) {
  const res = await fetch(`/api/content/collections?id=${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error || `Delete failed (${res.status})`);
  return json as { data?: { unassigned?: number } };
}

export function CollectionsEditor() {
  const qc = useQueryClient();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [deleting, setDeleting] = useState<PodcastCategory | null>(null);

  const query = useQuery({
    queryKey: ['podcast-categories'],
    queryFn: async (): Promise<PodcastCategoriesResponse> => {
      const res = await fetch('/api/content/collections', { cache: 'no-store' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || `Failed to load (${res.status})`);
      return json.data as PodcastCategoriesResponse;
    }
  });

  const saveMutation = useMutation({
    mutationFn: saveCategory,
    onSuccess: (_data, variables) => {
      toast.success(variables.id ? 'Category updated' : 'Category created');
      qc.invalidateQueries({ queryKey: ['podcast-categories'] });
      setDraft(null);
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : 'Could not save category')
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteCategory(id),
    onSuccess: (data) => {
      const n = data.data?.unassigned ?? 0;
      toast.success(n > 0 ? `Category deleted — ${n} episode(s) unassigned` : 'Category deleted');
      qc.invalidateQueries({ queryKey: ['podcast-categories'] });
      setDeleting(null);
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : 'Could not delete category')
  });

  const isSaving = saveMutation.isPending;

  if (query.isLoading) {
    return (
      <div className='grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3'>
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className='h-[220px] w-full rounded-lg' />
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
            If this mentions <code>sort_order</code>, apply the{' '}
            <code>collections_admin</code> migration first (<code>npx supabase db push</code>).
          </span>
          <Button size='sm' variant='outline' onClick={() => query.refetch()}>
            <IconRefresh className='mr-1.5 h-4 w-4' /> Retry
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  const categories = query.data?.categories ?? [];

  return (
    <div className='flex flex-col gap-4'>
      <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
        <p className='text-muted-foreground max-w-xl text-sm'>
          Podcast categories are your content <strong>collections</strong>. Each one is a browse
          tile in the app; episodes appear under a category when their <em>Collection</em> is set to
          it. Lower <em>order</em> shows first.
        </p>
        <Button onClick={() => setDraft({ ...EMPTY_DRAFT })} className='shrink-0'>
          <IconPlus className='mr-1.5 h-4 w-4' /> Add category
        </Button>
      </div>

      {categories.length === 0 ? (
        <p className='text-muted-foreground text-sm'>No categories yet — add your first one.</p>
      ) : (
        <div className='grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3'>
          {categories.map((c) => (
            <Card key={c.id} className='overflow-hidden'>
              <div className='bg-muted relative flex h-32 items-center justify-center'>
                {c.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={c.image} alt={c.name} className='h-full w-full object-cover' />
                ) : (
                  <IconPhoto className='text-muted-foreground/40 h-8 w-8' />
                )}
                {c.featured && (
                  <Badge className='absolute right-2 top-2 gap-1'>
                    <IconStarFilled className='h-3 w-3' /> Featured
                  </Badge>
                )}
              </div>
              <CardContent className='space-y-2 p-4'>
                <div className='flex items-center justify-between gap-2'>
                  <h3 className='truncate text-base font-semibold'>{c.name || '(untitled)'}</h3>
                  <span className='text-muted-foreground shrink-0 text-xs'>#{c.sort_order}</span>
                </div>
                {c.description ? (
                  <p className='text-muted-foreground line-clamp-2 text-xs'>{c.description}</p>
                ) : (
                  <p className='text-muted-foreground/50 text-xs italic'>No description</p>
                )}
                <div className='text-muted-foreground/60 truncate text-[11px]'>id: {c.id}</div>
                <div className='flex gap-2 pt-1'>
                  <Button size='sm' variant='outline' onClick={() => setDraft(toDraft(c))}>
                    <IconPencil className='mr-1 h-3.5 w-3.5' /> Edit
                  </Button>
                  <Button
                    size='sm'
                    variant='outline'
                    className='text-red-500 hover:text-red-500'
                    onClick={() => setDeleting(c)}
                  >
                    <IconTrash className='mr-1 h-3.5 w-3.5' /> Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create / edit dialog */}
      <Dialog open={!!draft} onOpenChange={(open) => !open && !isSaving && setDraft(null)}>
        <DialogContent className='max-h-[90vh] overflow-y-auto sm:max-w-lg'>
          <DialogHeader>
            <DialogTitle>{draft?.id ? 'Edit category' : 'New category'}</DialogTitle>
            <DialogDescription>
              {draft?.id
                ? 'Update this podcast category.'
                : 'Create a podcast category (collection). You can assign episodes to it from the content editor.'}
            </DialogDescription>
          </DialogHeader>

          {draft && (
            <div className='space-y-4 py-2'>
              <div className='space-y-1.5'>
                <Label htmlFor='cat-name'>Name</Label>
                <Input
                  id='cat-name'
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  placeholder='e.g. Transfer Showet'
                />
              </div>

              <div className='space-y-1.5'>
                <Label htmlFor='cat-desc'>Description</Label>
                <Textarea
                  id='cat-desc'
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  placeholder='Optional short description'
                  rows={3}
                />
              </div>

              <div className='space-y-1.5'>
                <Label>Cover image</Label>
                <ImageUploader
                  value={draft.image}
                  onChange={(url) => setDraft({ ...draft, image: url })}
                  onClear={() => setDraft({ ...draft, image: '' })}
                />
              </div>

              <div className='flex items-center gap-6'>
                <div className='space-y-1.5'>
                  <Label htmlFor='cat-order'>Order</Label>
                  <Input
                    id='cat-order'
                    type='number'
                    className='w-24'
                    value={draft.sort_order}
                    onChange={(e) => setDraft({ ...draft, sort_order: Number(e.target.value) || 0 })}
                  />
                </div>
                <div className='flex items-center gap-2 pt-5'>
                  <Switch
                    id='cat-featured'
                    checked={draft.featured}
                    onCheckedChange={(v) => setDraft({ ...draft, featured: v })}
                  />
                  <Label htmlFor='cat-featured'>Featured</Label>
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant='outline' onClick={() => setDraft(null)} disabled={isSaving}>
              Cancel
            </Button>
            <Button
              onClick={() => draft && saveMutation.mutate(draft)}
              disabled={isSaving || !draft?.name.trim()}
            >
              {isSaving ? 'Saving…' : draft?.id ? 'Save changes' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <AlertDialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deleting?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the category. Any episodes assigned to it stay in the app but become
              uncategorised (they won&apos;t appear under any browse tile until reassigned). This
              can&apos;t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className='bg-red-600 hover:bg-red-600/90'
              onClick={(e) => {
                e.preventDefault();
                if (deleting) deleteMutation.mutate(deleting.id);
              }}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? 'Deleting…' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
