'use client';

import { Badge } from '@/components/ui/badge';
import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import { Column, ColumnDef } from '@tanstack/react-table';
import { Calendar } from 'lucide-react';
import type { NotificationLog } from '@/lib/notifications';
import Link from 'next/link';

export const columns: ColumnDef<NotificationLog, unknown>[] = [
  {
    accessorKey: 'type',
    header: ({ column }: { column: Column<NotificationLog, unknown> }) => (
      <DataTableColumnHeader column={column} title='Type' />
    ),
    cell: ({ cell, row }) => (
      <Link
        href={`/dashboard/notifications/${row.original.id}`}
        className='hover:underline'
      >
        {cell.getValue<NotificationLog['type']>()}
      </Link>
    ),
    enableSorting: true
  },
  {
    accessorKey: 'sent',
    header: ({ column }: { column: Column<NotificationLog, unknown> }) => (
      <DataTableColumnHeader column={column} title='Sent' />
    ),
    cell: ({ cell }) => {
      const sent = cell.getValue<NotificationLog['sent']>() as number;
      return <Badge variant='success'>{sent}</Badge>;
    },
    enableSorting: true
  },
  {
    accessorKey: 'errors',
    header: ({ column }: { column: Column<NotificationLog, unknown> }) => (
      <DataTableColumnHeader column={column} title='Errors' />
    ),
    cell: ({ cell }) => {
      const errors = cell.getValue<NotificationLog['errors']>() as number;
      return <span>{errors}</span>;
    },
    enableSorting: true
  },
  {
    id: 'created_at',
    accessorKey: 'created_at',
    header: ({ column }: { column: Column<NotificationLog, unknown> }) => (
      <DataTableColumnHeader column={column} title='Delivered' />
    ),
    cell: ({ cell }) => {
      const value = cell.getValue<NotificationLog['created_at']>();
      return new Date(value).toLocaleString("de-DE");
    },
    enableSorting: true,
    meta: {
      label: 'Delivered',
      icon: Calendar
    }
  }
];


