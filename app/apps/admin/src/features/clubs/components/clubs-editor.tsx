'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { IconAlertTriangle, IconPlus, IconTrash } from '@tabler/icons-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { ClubRecord, ClubsResponse } from '@/app/api/clubs/route';

const LEAGUE_LABELS: Record<string, string> = {
  premier_league: 'Premier League',
  championship: 'Championship'
};

/** Blank slate for a new club, in the colours of nothing in particular. */
const EMPTY: ClubRecord = {
  code: '',
  name: '',
  long_name: '',
  league: 'championship',
  background_from: '#2D0539',
  background_to: '#1A0028',
  foreground: '#FAF9FB',
  submission: null,
  background_opacity: 0.25,
  sort_order: 0,
  active: true
};

async function send(method: 'POST' | 'PUT', club: Partial<ClubRecord>) {
  const res = await fetch('/api/clubs', {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(club)
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error || `Save failed (${res.status})`);
  return json;
}

async function remove(code: string) {
  const res = await fetch(`/api/clubs?code=${encodeURIComponent(code)}`, { method: 'DELETE' });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error || `Delete failed (${res.status})`);
  return json;
}

/**
 * The club exactly as the app draws it: the two background colours as a gradient,
 * with the club code on top in the foreground colour.
 *
 * This is the point of the preview — foreground against background is the pairing
 * that goes wrong, and it is invisible in two hex fields side by side.
 */
function ClubSwatch({ club }: { club: Pick<ClubRecord, 'code' | 'background_from' | 'background_to' | 'foreground'> }) {
  return (
    <div
      className='flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border text-sm font-bold tracking-wide'
      style={{
        background: `linear-gradient(135deg, ${club.background_from}, ${club.background_to})`,
        color: club.foreground
      }}
    >
      {club.code || '—'}
    </div>
  );
}

function ColorField({
  label,
  value,
  onChange,
  optional
}: {
  label: string;
  value: string | null;
  onChange: (value: string) => void;
  optional?: boolean;
}) {
  return (
    <div className='space-y-2'>
      <Label>
        {label}
        {optional && <span className='text-muted-foreground ml-1 text-xs font-normal'>(optional)</span>}
      </Label>
      <div className='flex items-center gap-2'>
        {/* The native colour picker only understands 6-digit hex, so it is a
            companion to the text field rather than a replacement — some clubs
            carry an 8-digit value with alpha. */}
        <input
          type='color'
          aria-label={`${label} colour picker`}
          value={/^#[0-9a-fA-F]{6}$/.test(value ?? '') ? (value as string) : '#000000'}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className='h-9 w-12 shrink-0 cursor-pointer rounded border bg-transparent p-1'
        />
        <Input value={value ?? ''} onChange={(e) => onChange(e.target.value)} placeholder='#EF0107' spellCheck={false} />
      </div>
    </div>
  );
}

function ClubDialog({
  club,
  isNew,
  open,
  onOpenChange
}: {
  club: ClubRecord;
  isNew: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const qc = useQueryClient();
  const [draft, setDraft] = useState<ClubRecord>(club);

  const set = <K extends keyof ClubRecord>(key: K, value: ClubRecord[K]) =>
    setDraft((previous) => ({ ...previous, [key]: value }));

  const mutation = useMutation({
    mutationFn: () => send(isNew ? 'POST' : 'PUT', draft),
    onSuccess: () => {
      toast.success(isNew ? `${draft.name} added` : `${draft.name} updated`);
      qc.invalidateQueries({ queryKey: ['clubs'] });
      onOpenChange(false);
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : 'Could not save club')
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='max-h-[90vh] overflow-y-auto sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>{isNew ? 'Add club' : `Edit ${club.name}`}</DialogTitle>
          <DialogDescription>
            Colours take effect the next time someone opens the app — no release needed.
          </DialogDescription>
        </DialogHeader>

        <div className='flex items-center gap-4 rounded-lg border p-4'>
          <ClubSwatch club={draft} />
          <div className='text-sm'>
            <div className='font-medium'>{draft.name || 'Club name'}</div>
            <div className='text-muted-foreground'>{draft.long_name || 'Full club name'}</div>
          </div>
        </div>

        <div className='grid gap-4 sm:grid-cols-2'>
          <div className='space-y-2'>
            <Label>Code</Label>
            <Input
              value={draft.code}
              onChange={(e) => set('code', e.target.value.toUpperCase())}
              placeholder='QPR'
              maxLength={4}
              /* The code is what every profile, fixture and prediction points at.
                 Changing it on an existing club would orphan all of them, so it is
                 only editable while creating one. */
              disabled={!isNew}
              spellCheck={false}
            />
            {!isNew && <p className='text-muted-foreground text-xs'>The code cannot be changed once a club exists.</p>}
          </div>

          <div className='space-y-2'>
            <Label>League</Label>
            <Select value={draft.league ?? 'none'} onValueChange={(v) => set('league', v === 'none' ? null : (v as ClubRecord['league']))}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='premier_league'>Premier League</SelectItem>
                <SelectItem value='championship'>Championship</SelectItem>
                <SelectItem value='none'>No league</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className='space-y-2'>
            <Label>Short name</Label>
            <Input value={draft.name} onChange={(e) => set('name', e.target.value)} placeholder='Man Utd' />
            <p className='text-muted-foreground text-xs'>Shown in the team picker.</p>
          </div>

          <div className='space-y-2'>
            <Label>Full name</Label>
            <Input value={draft.long_name} onChange={(e) => set('long_name', e.target.value)} placeholder='Manchester United' />
            <p className='text-muted-foreground text-xs'>Shown on profiles.</p>
          </div>

          <ColorField label='Background from' value={draft.background_from} onChange={(v) => set('background_from', v)} />
          <ColorField label='Background to' value={draft.background_to} onChange={(v) => set('background_to', v)} />
          <ColorField label='Text colour' value={draft.foreground} onChange={(v) => set('foreground', v)} />
          <ColorField label='Prediction colour' value={draft.submission} onChange={(v) => set('submission', v)} optional />

          <div className='space-y-2'>
            <Label>Background opacity</Label>
            <Input
              type='number'
              min={0}
              max={1}
              step={0.05}
              value={draft.background_opacity ?? ''}
              onChange={(e) => set('background_opacity', e.target.value === '' ? null : Number(e.target.value))}
            />
            <p className='text-muted-foreground text-xs'>0-1. How strongly the colours show behind fixtures.</p>
          </div>

          <div className='space-y-2'>
            <Label>Sort order</Label>
            <Input type='number' value={draft.sort_order} onChange={(e) => set('sort_order', Number(e.target.value))} />
            <p className='text-muted-foreground text-xs'>Lower comes first in the picker.</p>
          </div>
        </div>

        <div className='flex items-center justify-between rounded-lg border p-4'>
          <div>
            <Label htmlFor='club-active'>Shown in the team picker</Label>
            <p className='text-muted-foreground text-xs'>
              Turn this off to retire a club. Anyone who already supports it keeps their colours.
            </p>
          </div>
          <Switch id='club-active' checked={draft.active} onCheckedChange={(v) => set('active', v)} />
        </div>

        <DialogFooter>
          <Button variant='outline' onClick={() => onOpenChange(false)} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button onClick={() => mutation.mutate()} disabled={mutation.isPending}>
            {mutation.isPending ? 'Saving…' : isNew ? 'Add club' : 'Save changes'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ClubRow({ club, onEdit }: { club: ClubRecord; onEdit: () => void }) {
  const qc = useQueryClient();

  const deletion = useMutation({
    mutationFn: () => remove(club.code),
    onSuccess: () => {
      toast.success(`${club.name} deleted`);
      qc.invalidateQueries({ queryKey: ['clubs'] });
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : 'Could not delete club')
  });

  const supporters = club.supporters ?? 0;

  return (
    <TableRow className={club.active ? undefined : 'opacity-60'}>
      <TableCell>
        <ClubSwatch club={club} />
      </TableCell>
      <TableCell>
        <div className='font-medium'>{club.name}</div>
        <div className='text-muted-foreground text-xs'>{club.long_name}</div>
      </TableCell>
      <TableCell className='font-mono text-xs'>{club.code}</TableCell>
      <TableCell>
        {club.league ? (
          <Badge variant='secondary'>{LEAGUE_LABELS[club.league]}</Badge>
        ) : (
          <span className='text-muted-foreground text-xs'>No league</span>
        )}
      </TableCell>
      <TableCell className='tabular-nums'>{supporters.toLocaleString('da-DK')}</TableCell>
      <TableCell>
        {club.active ? (
          <span className='text-xs text-emerald-500'>Shown</span>
        ) : (
          <span className='text-muted-foreground/70 text-xs'>Retired</span>
        )}
      </TableCell>
      <TableCell className='text-right'>
        <div className='flex justify-end gap-2'>
          <Button variant='outline' size='sm' onClick={onEdit}>
            Edit
          </Button>
          <Button
            variant='ghost'
            size='sm'
            /* A club with supporters cannot be deleted — the database refuses it.
               Disabling the button says so before the click rather than after. */
            disabled={supporters > 0 || deletion.isPending}
            title={supporters > 0 ? 'Has supporters — retire it instead' : 'Delete club'}
            onClick={() => {
              if (confirm(`Delete ${club.name}? This cannot be undone.`)) deletion.mutate();
            }}
          >
            <IconTrash className='h-4 w-4' />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}

export function ClubsEditor() {
  const [editing, setEditing] = useState<{ club: ClubRecord; isNew: boolean } | null>(null);

  const query = useQuery({
    queryKey: ['clubs'],
    queryFn: async (): Promise<ClubsResponse> => {
      const res = await fetch('/api/clubs', { cache: 'no-store' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || `Failed to load (${res.status})`);
      return json.data as ClubsResponse;
    }
  });

  const clubs = useMemo(() => query.data?.clubs ?? [], [query.data]);

  /* A new club goes to the end of the picker unless the admin says otherwise —
     inserting it into the middle of an established order would be a surprise. */
  const nextSortOrder = useMemo(() => (clubs.length ? Math.max(...clubs.map((c) => c.sort_order)) + 10 : 0), [clubs]);

  if (query.isLoading) {
    return <Skeleton className='h-[500px] w-full rounded-lg' />;
  }

  if (query.isError) {
    return (
      <Alert variant='destructive'>
        <IconAlertTriangle className='h-4 w-4' />
        <AlertTitle>Could not load clubs</AlertTitle>
        <AlertDescription>{query.error instanceof Error ? query.error.message : 'Unknown error'}</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className='space-y-4'>
      <div className='flex justify-end'>
        <Button onClick={() => setEditing({ club: { ...EMPTY, sort_order: nextSortOrder }, isNew: true })}>
          <IconPlus className='mr-2 h-4 w-4' />
          Add club
        </Button>
      </div>

      <div className='rounded-lg border'>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className='w-[72px]'>Colours</TableHead>
              <TableHead>Club</TableHead>
              <TableHead>Code</TableHead>
              <TableHead>League</TableHead>
              <TableHead>Supporters</TableHead>
              <TableHead>Picker</TableHead>
              <TableHead className='text-right'>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {clubs.map((club) => (
              <ClubRow key={club.code} club={club} onEdit={() => setEditing({ club, isNew: false })} />
            ))}
          </TableBody>
        </Table>
      </div>

      {editing && (
        /* Keyed on the club code so opening a different club remounts the dialog
           with that club's values, instead of keeping the previous draft. */
        <ClubDialog
          key={editing.isNew ? 'new' : editing.club.code}
          club={editing.club}
          isNew={editing.isNew}
          open
          onOpenChange={(open) => !open && setEditing(null)}
        />
      )}
    </div>
  );
}
