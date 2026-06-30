'use client';
import { Badge } from '@/components/ui/badge';
import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import { publicContentRowSchema } from 'auth/supabase/database.schemas';
import { z } from 'zod';
import { Column, ColumnDef } from '@tanstack/react-table';
import { Text, Eye, EyeOff, Clock, Calendar } from 'lucide-react';
import { Icons } from '@/components/icons';
import Image from 'next/image';
import Link from 'next/link';
import { CellAction } from './cell-action';
import { CONTENT_TYPE_OPTIONS, DISPLAY_TYPE_OPTIONS } from './options';

type PublicContentRow = z.infer<typeof publicContentRowSchema>;

// Function to generate columns with dynamic collection options
export const getColumns = (collectionOptions: Array<{ value: string; label: string }> = []): ColumnDef<PublicContentRow>[] => {
  // Create a lookup map for collection ID to name
  const collectionMap = new Map(collectionOptions.map(option => [option.value, option.label]));
  
  return [
  {
    accessorKey: 'image',
    header: 'Image',
    cell: ({ row }) => {
      const imageUrl = row.getValue('image') as string | null;
      const title = row.getValue('title') as string;
      
      return (
        <div className='relative aspect-video w-16'>
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt={title}
              fill
              className='rounded-lg object-cover'
            />
          ) : (
            <div className='flex h-full w-full items-center justify-center rounded-lg bg-muted'>
              <Icons.tv className='h-4 w-4 text-muted-foreground' />
            </div>
          )}
        </div>
      );
    }
  },
  {
    id: 'title',
    accessorKey: 'title',
    header: ({ column }: { column: Column<PublicContentRow, unknown> }) => (
      <DataTableColumnHeader column={column} title='Title' />
    ),
    cell: ({ cell, row }) => (
      <div className="max-w-[200px] truncate font-medium">
        <Link 
          href={`/dashboard/content/${row.original.id}`}
          className="hover:underline"
        >
          {cell.getValue<PublicContentRow['title']>()}
        </Link>
      </div>
    ),
    meta: {
      label: 'Title',
      placeholder: 'Search content...',
      variant: 'text',
      icon: Text
    },
    enableColumnFilter: true,
    enableSorting: true
  },
  {
    id: 'collection',
    accessorKey: 'collection',
    header: ({ column }: { column: Column<PublicContentRow, unknown> }) => (
      <DataTableColumnHeader column={column} title='Collection' />
    ),
    cell: ({ cell }) => {
      const collectionId = cell.getValue<PublicContentRow['collection']>();
      if (!collectionId) return '—';
      
      // Look up the collection name by ID
      const collectionName = collectionMap.get(collectionId) || collectionId;
      
      return (
        <Badge variant='secondary'>
          {collectionName}
        </Badge>
      );
    },
    enableColumnFilter: true,
    enableSorting: true,
    meta: {
      label: 'Collection',
      variant: 'multiSelect',
      options: collectionOptions
    }
  },
  {
    id: 'created_at',
    accessorKey: 'created_at',
    header: ({ column }: { column: Column<PublicContentRow, unknown> }) => (
      <DataTableColumnHeader column={column} title='Created' />
    ),
    cell: ({ cell }) => {
      const dateValue = cell.getValue<PublicContentRow['created_at']>();
      return new Date(dateValue).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    },
    enableSorting: true,
    meta: {
      label: 'Created',
      icon: Calendar
    }
  },
  {
    id: 'content_type',
    accessorKey: 'content_type',
    header: ({ column }: { column: Column<PublicContentRow, unknown> }) => (
      <DataTableColumnHeader column={column} title='Content Type' />
    ),
    cell: ({ cell }) => {
      const contentType = cell.getValue<PublicContentRow['content_type']>();
      const Icon = contentType === 'Video' ? Icons.tv : Icons.headphones;

      return (
        <Badge variant='outline' className='capitalize'>
          <Icon className="mr-1 h-3 w-3" />
          {contentType}
        </Badge>
      );
    },
    enableColumnFilter: true,
    enableSorting: true,
    meta: {
      label: 'Content Type',
      variant: 'multiSelect',
      options: CONTENT_TYPE_OPTIONS
    }
  },
  {
    id: 'type',
    accessorKey: 'type',
    header: ({ column }: { column: Column<PublicContentRow, unknown> }) => (
      <DataTableColumnHeader column={column} title='Display Type' />
    ),
    cell: ({ cell }) => {
      const displayType = cell.getValue<PublicContentRow['type']>();

      return (
        <Badge variant='outline' className='capitalize'>
          {displayType}
        </Badge>
      );
    },
    enableColumnFilter: true,
    enableSorting: true,
    meta: {
      label: 'Display Type',
      variant: 'multiSelect',
      options: DISPLAY_TYPE_OPTIONS
    }
  },
  {
    accessorKey: 'duration',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Duration' />
    ),
    cell: ({ cell }) => {
      const duration = cell.getValue<PublicContentRow['duration']>();
      const minutes = Math.floor(duration / 60);
      const seconds = duration % 60;
      return (
        <div className="flex items-center">
          <Clock className="mr-1 h-3 w-3" />
          {minutes}:{seconds.toString().padStart(2, '0')}
        </div>
      );
    },
    enableSorting: true
  },
  {
    accessorKey: 'episode',
    header: 'Episode',
    cell: ({ cell }) => {
      const episode = cell.getValue<PublicContentRow['episode']>();
      return episode ? episode.toString() : '—';
    },
    enableSorting: true
  },
  {
    accessorKey: 'season',
    header: 'Season',
    cell: ({ cell }) => {
      const season = cell.getValue<PublicContentRow['season']>();
      return season ? season.toString() : '—';
    },
    enableSorting: true
  },
  {
    accessorKey: 'published',
    header: 'Status',
    cell: ({ cell, row }) => {
      const published = cell.getValue<PublicContentRow['published']>();
      const hidden = row.original.hidden;
      
      if (hidden) {
        return (
          <Badge variant='destructive'>
            <EyeOff className="mr-1 h-3 w-3" />
            Hidden
          </Badge>
        );
      }
      
      return published ? (
        <Badge variant='success'>
          <Eye className="mr-1 h-3 w-3" />
          Published
        </Badge>
      ) : (
        <Badge variant='secondary'>
          Draft
        </Badge>
      );
    }
  },
  {
    id: 'actions',
    cell: ({ row }) => <CellAction data={row.original} />
  }
];
};

// Default export with empty collection options for backward compatibility
export const columns = getColumns();
