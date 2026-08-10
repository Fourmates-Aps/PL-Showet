'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { IconAlertTriangle, IconRefresh, IconReload, IconTrophy } from '@tabler/icons-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { DrawWinnerRow } from '@/app/api/prize-draws/results/route';

const formatDate = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', {
    timeZone: 'Europe/Copenhagen',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

export function DrawWinners() {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ['prize-draw-winners'],
    queryFn: async (): Promise<DrawWinnerRow[]> => {
      const res = await fetch('/api/prize-draws/results', { cache: 'no-store' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || `Failed to load winners (${res.status})`);
      return (json.data?.winners ?? []) as DrawWinnerRow[];
    }
  });

  const rerun = useMutation({
    mutationFn: async (prize_id: string) => {
      const res = await fetch('/api/prize-draws/results', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prize_id })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || `Re-run failed (${res.status})`);
      return json;
    },
    onSuccess: () => {
      toast.success('Draw re-run — a new winner has been picked');
      qc.invalidateQueries({ queryKey: ['prize-draw-winners'] });
      qc.invalidateQueries({ queryKey: ['prize-draws'] });
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : 'Could not re-run')
  });

  return (
    <Card>
      <CardHeader className='flex flex-row items-center justify-between space-y-0'>
        <CardTitle className='flex items-center gap-2 text-base'>
          <IconTrophy className='h-4 w-4' /> Winners
        </CardTitle>
        <Button size='sm' variant='ghost' onClick={() => query.refetch()} disabled={query.isFetching}>
          <IconRefresh className='mr-1.5 h-4 w-4' /> Refresh
        </Button>
      </CardHeader>
      <CardContent>
        {query.isLoading ? (
          <div className='flex flex-col gap-2'>
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className='h-10 w-full' />
            ))}
          </div>
        ) : query.isError ? (
          <Alert variant='destructive'>
            <IconAlertTriangle className='h-4 w-4' />
            <AlertTitle>Couldn&apos;t load winners</AlertTitle>
            <AlertDescription>{query.error instanceof Error ? query.error.message : 'Unknown error'}</AlertDescription>
          </Alert>
        ) : (query.data ?? []).length === 0 ? (
          <p className='text-muted-foreground py-6 text-center text-sm'>No draws have run yet — winners appear here automatically.</p>
        ) : (
          <div className='overflow-x-auto'>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Prize</TableHead>
                  <TableHead>Winner</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead className='text-right'>Participants</TableHead>
                  <TableHead>Drawn</TableHead>
                  <TableHead className='text-right'>Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(query.data ?? []).map((w) => (
                  <TableRow key={w.id}>
                    <TableCell className='font-medium'>{w.prize_title}</TableCell>
                    <TableCell>{w.winner_name || '—'}</TableCell>
                    <TableCell className='text-muted-foreground'>{w.winner_email || '—'}</TableCell>
                    <TableCell className='text-right'>
                      <Badge variant='secondary'>{w.total_participants ?? '—'}</Badge>
                    </TableCell>
                    <TableCell className='text-muted-foreground whitespace-nowrap'>{formatDate(w.executed_at)}</TableCell>
                    <TableCell className='text-right'>
                      <Button
                        size='sm'
                        variant='ghost'
                        disabled={rerun.isPending}
                        onClick={() => {
                          if (window.confirm(`Re-run the draw for "${w.prize_title}"? This clears the current winner and draws again.`)) {
                            rerun.mutate(w.prize_id);
                          }
                        }}
                      >
                        <IconReload className='mr-1.5 h-3.5 w-3.5' /> Re-run
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
