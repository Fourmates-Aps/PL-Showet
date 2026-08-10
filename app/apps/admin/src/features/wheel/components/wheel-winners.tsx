'use client';

import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { IconAlertTriangle, IconRefresh, IconTrophy } from '@tabler/icons-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import type { WheelWinner } from '@/app/api/wheel/winners/route';

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });

export function WheelWinners() {
  const query = useQuery({
    queryKey: ['wheel-winners'],
    queryFn: async (): Promise<WheelWinner[]> => {
      const res = await fetch('/api/wheel/winners', { cache: 'no-store' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || `Failed to load winners (${res.status})`);
      return (json.data?.winners ?? []) as WheelWinner[];
    }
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
          <p className='text-muted-foreground py-6 text-center text-sm'>No winners yet — they&apos;ll appear here as members win.</p>
        ) : (
          <div className='overflow-x-auto'>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Member</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Prize</TableHead>
                  <TableHead>Team</TableHead>
                  <TableHead className='text-right'>Won</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(query.data ?? []).map((w) => (
                  <TableRow key={w.id}>
                    <TableCell className='font-medium'>{w.full_name || '—'}</TableCell>
                    <TableCell className='text-muted-foreground'>{w.email || '—'}</TableCell>
                    <TableCell>
                      <Badge variant='secondary'>{w.segment_label}</Badge>
                    </TableCell>
                    <TableCell className='text-muted-foreground'>{w.fan_of || '—'}</TableCell>
                    <TableCell className='text-muted-foreground text-right whitespace-nowrap'>{formatDate(w.created_at)}</TableCell>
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
