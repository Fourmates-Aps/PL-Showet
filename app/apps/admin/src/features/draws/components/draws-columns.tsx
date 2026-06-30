'use client';

import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import type { ColumnDef } from '@tanstack/react-table';
import type { DrawRow } from '@/lib/draws';
import Link from 'next/link';

export const drawsColumns: ColumnDef<DrawRow>[] = [
  {
    accessorKey: 'user_id',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='User ID' />
    ),
    enableSorting: true
  },
  {
    accessorKey: 'full_name',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Full Name' />
    ),
    enableSorting: true
  },
  {
    accessorKey: 'email',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Email' />
    ),
    cell: ({ cell }) => {
      const value = cell.getValue<string>();
      return <Link 
        href={`mailto:${value}`}
        className='hover:underline'
      >{value}</Link>;
    },
    enableSorting: true
  },
  {
    accessorKey: 'fan_of',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Fan Of' />
    ),
    enableSorting: true
  },
  {
    accessorKey: 'type',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Type' />
    ),
    enableSorting: true
  },
  {
    accessorKey: 'created_at',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Created At' />
    ),
    cell: ({ cell }) => {
      const value = cell.getValue<string>();
      const date = new Date(value);
      const now = new Date();
      const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
      const isRecent = date > threeDaysAgo;
      
      return (
        <span
          className={
            isRecent
              ? 'inline-flex rounded bg-orange-500 px-2 py-0.5 text-xs font-medium text-white'
              : ''
          }
        >
          {date.toLocaleString('de-DE')}
        </span>
      );
    },
    enableSorting: true
  }
];



