'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { IconSearch } from '@tabler/icons-react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { MembershipFilter, UserRow, UsersListResponse } from '@/features/users/types';

const PAGE_SIZE = 25;

const initials = (row: UserRow) =>
  (row.full_name || row.public_name || row.username || row.email || '?')
    .split(' ')
    .map((s) => s[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

const MembershipBadge = ({ row }: { row: UserRow }) => {
  if (row.is_member && row.is_legacy_member) {
    return (
      <div className='flex flex-wrap gap-1'>
        <Badge>RevenueCat</Badge>
        <Badge variant='secondary'>Legacy</Badge>
      </div>
    );
  }
  if (row.is_member) return <Badge>RevenueCat</Badge>;
  if (row.is_legacy_member) return <Badge variant='secondary'>Legacy</Badge>;
  return <Badge variant='outline'>Free</Badge>;
};

export function UsersTable() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [filter, setFilter] = useState<MembershipFilter>('all');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<UsersListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Debounce the search box.
  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim()), 350);
    return () => clearTimeout(t);
  }, [query]);

  // Reset to page 1 whenever the query or filter changes.
  useEffect(() => setPage(1), [debounced, filter]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE), filter });
    if (debounced) params.set('query', debounced);
    fetch(`/api/users?${params.toString()}`, { cache: 'no-store' })
      .then(async (r) => {
        if (!r.ok) throw new Error(r.status === 403 ? 'You are not authorised to view users.' : 'Failed to load users.');
        return (await r.json()) as UsersListResponse;
      })
      .then((json) => {
        if (!cancelled) setData(json);
      })
      .catch((e) => {
        if (!cancelled) setError(e.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [debounced, filter, page]);

  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const rangeStart = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(page * PAGE_SIZE, total);
  const rows = useMemo(() => data?.rows ?? [], [data]);

  return (
    <div className='flex flex-col gap-4'>
      <div className='flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between'>
        <div className='relative w-full sm:max-w-sm'>
          <IconSearch className='text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2' />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder='Search name, username, email or id…'
            className='pl-9'
          />
        </div>
        <Select value={filter} onValueChange={(v) => setFilter(v as MembershipFilter)}>
          <SelectTrigger className='w-full sm:w-48'>
            <SelectValue placeholder='Membership' />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='all'>All members</SelectItem>
            <SelectItem value='member'>Premium (any)</SelectItem>
            <SelectItem value='revenuecat'>RevenueCat</SelectItem>
            <SelectItem value='legacy'>Legacy</SelectItem>
            <SelectItem value='free'>Free</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {error ? (
        <div className='border-destructive/40 bg-destructive/5 text-destructive rounded-lg border p-6 text-sm'>{error}</div>
      ) : (
        <div className='rounded-lg border'>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Username</TableHead>
                <TableHead>Membership</TableHead>
                <TableHead>Joined</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 5 }).map((__, j) => (
                      <TableCell key={j}>
                        <Skeleton className='h-6 w-full' />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className='text-muted-foreground h-24 text-center'>
                    No users found.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow
                    key={row.id}
                    className='hover:bg-muted/50 cursor-pointer'
                    onClick={() => router.push(`/dashboard/users/${row.id}`)}
                  >
                    <TableCell>
                      <div className='flex items-center gap-3'>
                        <Avatar className='size-8'>
                          {row.avatar_url ? <AvatarImage src={row.avatar_url} alt='' /> : null}
                          <AvatarFallback>{initials(row)}</AvatarFallback>
                        </Avatar>
                        <span className='font-medium'>{row.full_name || row.public_name || '—'}</span>
                      </div>
                    </TableCell>
                    <TableCell className='text-muted-foreground'>{row.email || '—'}</TableCell>
                    <TableCell className='text-muted-foreground'>{row.username || '—'}</TableCell>
                    <TableCell>
                      <MembershipBadge row={row} />
                    </TableCell>
                    <TableCell className='text-muted-foreground'>
                      {row.created_at ? new Date(row.created_at).toLocaleDateString('da-DK') : '—'}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}

      <div className='flex items-center justify-between'>
        <p className='text-muted-foreground text-sm'>
          {total === 0 ? 'No results' : `${rangeStart}–${rangeEnd} of ${total}`}
        </p>
        <div className='flex items-center gap-2'>
          <Button variant='outline' size='sm' disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)}>
            Previous
          </Button>
          <span className='text-muted-foreground text-sm'>
            Page {page} / {totalPages}
          </span>
          <Button
            variant='outline'
            size='sm'
            disabled={page >= totalPages || loading}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
