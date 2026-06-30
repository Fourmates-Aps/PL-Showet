'use client';

import type { ColumnDef } from '@tanstack/react-table';
import Link from 'next/link';

export type FixturesTournamentRow = {
  tournament_name: string;
  season_id: string;
  name: string;
  created_at?: string;
  tournament_id: string;
  sportmonks_id: number;
};

export const fixturesTournamentsColumns: ColumnDef<FixturesTournamentRow>[] = [
  {
    accessorKey: 'tournament_name',
    header: 'Tournament',
    cell: ({ row }) => (
      <Link
        href={`/dashboard/fixtures/seasons/${row.original.season_id}`}
        className='hover:underline'
      >
        {row.original.tournament_name} {row.original.name}
      </Link>
    ),
    enableSorting: false
  },
  {
    accessorKey: 'tournament_id',
    header: 'Tournament ID',
    cell: ({ row }) => row.original.tournament_id,
    enableSorting: false
  },
  {
    accessorKey: 'sportmonks_id',
    header: 'Sportmonks ID',
    cell: ({ row }) => row.original.sportmonks_id,
    enableSorting: false
  }
];


