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
  IconTag,
  IconTrash
} from '@tabler/icons-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import {
  ToggleGroup,
  ToggleGroupItem
} from '@/components/ui/toggle-group';
import ImageUploader from '@/components/ui/image-uploader';
import type { DiscountCode } from '@/app/api/rabatkoder/route';

type Draft = {
  name: string;
  headline: string;
  code: string;
  image: string;
  image_mode: 'cover' | 'contain';
  sort_order: string;
  active: boolean;
};

const emptyDraft = (sortOrder: number): Draft => ({
  name: '',
  headline: '',
  code: '',
  image: '',
  image_mode: 'cover',
  sort_order: String(sortOrder),
  active: true
});

const toDraft = (c: DiscountCode): Draft => ({
  name: c.name ?? '',
  headline: c.headline ?? '',
  code: c.code ?? '',
  image: c.image ?? '',
  image_mode: c.image_mode === 'contain' ? 'contain' : 'cover',
  sort_order: String(c.sort_order ?? 0),
  active: c.active ?? true
});

const draftToBody = (draft: Draft) => ({
  name: draft.name.trim(),
  headline: draft.headline.trim(),
  code: draft.code.trim() || null,
  image: draft.image.trim() || null,
  image_mode: draft.image_mode,
  sort_order: Number.isFinite(parseInt(draft.sort_order, 10)) ? parseInt(draft.sort_order, 10) : 0,
  active: draft.active
});

async function createCode(draft: Draft) {
  const res = await fetch('/api/rabatkoder', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(draftToBody(draft))
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error || `Create failed (${res.status})`);
  return json;
}

async function updateCode(id: string, draft: Draft) {
  const res = await fetch('/api/rabatkoder', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, ...draftToBody(draft) })
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error || `Save failed (${res.status})`);
  return json;
}

async function deleteCode(id: string) {
  const res = await fetch(`/api/rabatkoder?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error || `Delete failed (${res.status})`);
  return json;
}

/** Shared card body — used for both existing codes and unsaved new drafts. */
function CodeFields({
  draft,
  setDraft,
  disabled
}: {
  draft: Draft;
  setDraft: React.Dispatch<React.SetStateAction<Draft>>;
  disabled: boolean;
}) {
  const set =
    (k: 'name' | 'headline' | 'code' | 'sort_order') =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setDraft((d) => ({ ...d, [k]: e.target.value }));

  return (
    <div className='grid gap-6 md:grid-cols-2'>
      {/* Fields */}
      <div className='flex flex-col gap-4'>
        <div className='grid gap-1.5'>
          <Label>
            Partner name <span className='text-destructive'>*</span>
          </Label>
          <Input
            value={draft.name}
            onChange={set('name')}
            placeholder='e.g. DIN HJEMMEBANE'
            aria-invalid={draft.name.trim().length === 0}
            disabled={disabled}
          />
        </div>

        <div className='grid gap-1.5'>
          <Label>
            Headline / description <span className='text-destructive'>*</span>
          </Label>
          <Textarea
            value={draft.headline}
            onChange={set('headline')}
            placeholder='e.g. Spar 10% på alt hos Din Hjemmebane.'
            rows={2}
            aria-invalid={draft.headline.trim().length === 0}
            disabled={disabled}
          />
        </div>

        <div className='grid gap-1.5'>
          <Label>Discount code</Label>
          <Input
            value={draft.code}
            onChange={set('code')}
            placeholder='e.g. PLSHOWET (leave empty for offers without a code)'
            disabled={disabled}
          />
        </div>

        <div className='flex items-center gap-6'>
          <div className='grid gap-1.5'>
            <Label>Order</Label>
            <Input
              type='number'
              value={draft.sort_order}
              onChange={set('sort_order')}
              className='w-24'
              disabled={disabled}
            />
          </div>
          <div className='grid gap-1.5'>
            <Label>Visible in app</Label>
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
      </div>

      {/* Image */}
      <div className='flex flex-col gap-3'>
        <div className='grid gap-1.5'>
          <Label>Image</Label>
          <ImageUploader
            value={draft.image}
            onChange={(url) => setDraft((d) => ({ ...d, image: url }))}
            onClear={() => setDraft((d) => ({ ...d, image: '' }))}
            disabled={disabled}
          />
        </div>
        <div className='grid gap-1.5'>
          <Label>Image fit</Label>
          <ToggleGroup
            type='single'
            value={draft.image_mode}
            onValueChange={(v) => v && setDraft((d) => ({ ...d, image_mode: v as 'cover' | 'contain' }))}
            variant='outline'
            size='sm'
            className='justify-start'
            disabled={disabled}
          >
            <ToggleGroupItem value='cover'>Cover (fill)</ToggleGroupItem>
            <ToggleGroupItem value='contain'>Contain (logo)</ToggleGroupItem>
          </ToggleGroup>
          <p className='text-muted-foreground text-xs'>
            Use “Cover” for photos, “Contain” for logos that shouldn’t be cropped.
          </p>
        </div>
      </div>
    </div>
  );
}

/** Existing, persisted discount code. */
function ExistingCard({ code }: { code: DiscountCode }) {
  const qc = useQueryClient();
  const [draft, setDraft] = React.useState<Draft>(toDraft(code));

  React.useEffect(() => {
    setDraft(toDraft(code));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code.name, code.headline, code.code, code.image, code.image_mode, code.sort_order, code.active]);

  const dirty = JSON.stringify(draft) !== JSON.stringify(toDraft(code));
  const valid = draft.name.trim().length > 0 && draft.headline.trim().length > 0;

  const save = useMutation({
    mutationFn: () => updateCode(code.id, draft),
    onSuccess: () => {
      toast.success(`“${draft.name}” saved`);
      qc.invalidateQueries({ queryKey: ['rabatkoder'] });
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : 'Could not save')
  });

  const remove = useMutation({
    mutationFn: () => deleteCode(code.id),
    onSuccess: () => {
      toast.success(`“${code.name}” removed`);
      qc.invalidateQueries({ queryKey: ['rabatkoder'] });
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : 'Could not remove')
  });

  const busy = save.isPending || remove.isPending;

  return (
    <Card>
      <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-3'>
        <CardTitle className='text-base'>{code.name || 'Untitled'}</CardTitle>
        {code.active ? (
          <Badge variant='secondary' className='gap-1'>
            <IconEye className='h-3 w-3' /> Visible
          </Badge>
        ) : (
          <Badge variant='outline' className='text-muted-foreground gap-1'>
            <IconEyeOff className='h-3 w-3' /> Hidden
          </Badge>
        )}
      </CardHeader>
      <CardContent>
        <CodeFields draft={draft} setDraft={setDraft} disabled={busy} />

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
              if (window.confirm(`Remove “${code.name}”?`)) remove.mutate();
            }}
          >
            <IconTrash className='mr-1.5 h-4 w-4' />
            {remove.isPending ? 'Removing…' : 'Remove'}
          </Button>
          {!valid && <span className='text-muted-foreground text-xs'>Name and headline are required.</span>}
          {valid && dirty && <span className='text-xs text-amber-500'>Unsaved changes</span>}
        </div>
      </CardContent>
    </Card>
  );
}

/** A brand-new, not-yet-saved discount code. */
function NewCard({ initialOrder, onDone, onCancel }: { initialOrder: number; onDone: () => void; onCancel: () => void }) {
  const qc = useQueryClient();
  const [draft, setDraft] = React.useState<Draft>(emptyDraft(initialOrder));
  const valid = draft.name.trim().length > 0 && draft.headline.trim().length > 0;

  const create = useMutation({
    mutationFn: () => createCode(draft),
    onSuccess: () => {
      toast.success(`“${draft.name}” added`);
      qc.invalidateQueries({ queryKey: ['rabatkoder'] });
      onDone();
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : 'Could not add')
  });

  return (
    <Card className='border-primary/40 border-dashed'>
      <CardHeader className='pb-3'>
        <CardTitle className='text-base'>New discount code</CardTitle>
      </CardHeader>
      <CardContent>
        <CodeFields draft={draft} setDraft={setDraft} disabled={create.isPending} />
        <div className='mt-5 flex flex-wrap items-center gap-3'>
          <Button size='sm' onClick={() => create.mutate()} disabled={!valid || create.isPending}>
            <IconPlus className='mr-1.5 h-4 w-4' />
            {create.isPending ? 'Adding…' : 'Add discount code'}
          </Button>
          <Button size='sm' variant='ghost' onClick={onCancel} disabled={create.isPending}>
            Cancel
          </Button>
          {!valid && <span className='text-muted-foreground text-xs'>Name and headline are required.</span>}
        </div>
      </CardContent>
    </Card>
  );
}

export function RabatkoderEditor() {
  const [adding, setAdding] = React.useState(false);

  const query = useQuery({
    queryKey: ['rabatkoder'],
    queryFn: async (): Promise<DiscountCode[]> => {
      const res = await fetch('/api/rabatkoder', { cache: 'no-store' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || `Failed to load discount codes (${res.status})`);
      return (json.data?.codes ?? []) as DiscountCode[];
    }
  });

  if (query.isLoading) {
    return (
      <div className='flex flex-col gap-4'>
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className='h-[280px] w-full rounded-lg' />
        ))}
      </div>
    );
  }

  if (query.isError) {
    return (
      <Alert variant='destructive'>
        <IconAlertTriangle className='h-4 w-4' />
        <AlertTitle>Couldn&apos;t load discount codes</AlertTitle>
        <AlertDescription className='flex flex-col items-start gap-3'>
          <span>{query.error instanceof Error ? query.error.message : 'Unknown error'}</span>
          <Button size='sm' variant='outline' onClick={() => query.refetch()}>
            <IconRefresh className='mr-1.5 h-4 w-4' /> Retry
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  const codes = query.data ?? [];
  const nextOrder = codes.length ? Math.max(...codes.map((c) => c.sort_order ?? 0)) + 1 : 0;

  return (
    <div className='flex flex-col gap-4'>
      <div className='flex items-center justify-between'>
        <p className='text-muted-foreground text-sm'>
          These appear on the app’s <span className='text-foreground font-medium'>Rabatkoder</span> page for members. Hidden
          codes stay saved but aren’t shown.
        </p>
        {!adding && (
          <Button size='sm' onClick={() => setAdding(true)}>
            <IconPlus className='mr-1.5 h-4 w-4' /> Add
          </Button>
        )}
      </div>

      {adding && <NewCard initialOrder={nextOrder} onDone={() => setAdding(false)} onCancel={() => setAdding(false)} />}

      {codes.length === 0 && !adding ? (
        <Alert>
          <IconTag className='h-4 w-4' />
          <AlertTitle>No discount codes yet</AlertTitle>
          <AlertDescription>Add your first partner discount so members can see it in the app.</AlertDescription>
        </Alert>
      ) : (
        codes.map((c) => <ExistingCard key={c.id} code={c} />)
      )}
    </div>
  );
}
