'use client';

import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import type { ColumnDef } from '@tanstack/react-table';
import Link from 'next/link';

export type RoundRow = {
  id: string;
  number: number;
  starts_at: string;
  published: boolean;
};

export const roundsColumns: ColumnDef<RoundRow>[] = [
  {
    accessorKey: 'number',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Number' />
    ),
    cell: ({ row }) => (
      <Link
        href={`/dashboard/fixtures/rounds/${row.original.id}`}
        className='hover:underline'
      >
        Round {row.original.number}
      </Link>
    ),
    enableSorting: true,
    sortingFn: (a, b) => b.original.number - a.original.number, // Sort by number DESC
    sortDescFirst: true
  },
  {
    accessorKey: 'id',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='ID' />
    ),
    cell: ({ row }) => (
      <Link
        href={`/dashboard/fixtures/rounds/${row.original.id}`}
        className='hover:underline'
      >
        {row.original.id}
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
        href={`/dashboard/fixtures/rounds/${row.original.id}`}
        className='hover:underline'
      >
        {new Date(row.original.starts_at).toLocaleString("de-DE")}
      </Link>
    ),
    enableSorting: true
  },
  {
    accessorKey: 'published',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Published' />
    ),
    cell: ({ row }) => (
      <Link
        href={`/dashboard/fixtures/rounds/${row.original.id}`}
        className='hover:underline'
      >
        {row.original.published ? (
          'Published'
        ) : (
          <span className='inline-flex rounded bg-red-500 px-2 py-0.5 text-xs font-medium text-white'>
            Not published
          </span>
        )}
      </Link>
    ),
    enableSorting: true
  }
];

