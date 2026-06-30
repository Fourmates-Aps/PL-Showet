'use client';

import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import type { ColumnDef } from '@tanstack/react-table';
import { fixturesMatchStateToReadableFormat } from 'auth/types';
import Link from 'next/link';

export type MatchRow = {
  id: string;
  home: string;
  away: string;
  home_score: number;
  away_score: number;
  motw: boolean;
  state: number;
  starts_at: string;
};

export const matchesColumns: ColumnDef<MatchRow>[] = [
  {
    id: 'match',
    header: () => 'Match',
    cell: ({ row }) => (
      <Link
        href={`/dashboard/fixtures/matches/${row.original.id}`}
        className='hover:underline'
      >
        {row.original.home} vs. {row.original.away}
      </Link>
    ),
    enableSorting: false
  },
  {
    accessorKey: 'home_score',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Home Score' />
    ),
    cell: ({ row }) => (
      <Link
        href={`/dashboard/fixtures/matches/${row.original.id}`}
        className='hover:underline'
      >
        {row.original.home_score}
      </Link>
    ),
    enableSorting: true
  },
  {
    accessorKey: 'away_score',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Away Score' />
    ),
    cell: ({ row }) => (
      <Link
        href={`/dashboard/fixtures/matches/${row.original.id}`}
        className='hover:underline'
      >
        {row.original.away_score}
      </Link>
    ),
    enableSorting: true
  },
  {
    accessorKey: 'motw',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='MOTW' />
    ),
    cell: ({ row }) => (
      <Link
        href={`/dashboard/fixtures/matches/${row.original.id}`}
        className='hover:underline'
      >
        {row.original.motw ? (
          <span className='rounded bg-gray-900 px-2 py-0.5 text-xs font-medium text-white'>
            MOTW
          </span>
        ) : (
          '-'
        )}
      </Link>
    ),
    enableSorting: true
  },
  {
    accessorKey: 'state',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='State' />
    ),
    cell: ({ row }) => (
      <Link
        href={`/dashboard/fixtures/matches/${row.original.id}`}
        className='hover:underline'
      >
        {fixturesMatchStateToReadableFormat[row.original.state] ??
          String(row.original.state)}
      </Link>
    ),
    enableSorting: true
  },
  {
    accessorKey: 'starts_at',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Starts At' />
    ),
    cell: ({ row }) => (
      <Link
        href={`/dashboard/fixtures/matches/${row.original.id}`}
        className='hover:underline'
      >
        {new Date(row.original.starts_at).toLocaleString("de-DE")}
      </Link>
    ),
    enableSorting: true
  }
];

