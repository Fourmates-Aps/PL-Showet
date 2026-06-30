'use client';

import { DataTable } from '@/components/ui/table/data-table';
import { DataTableToolbar } from '@/components/ui/table/data-table-toolbar';

import { useDataTable } from '@/hooks/use-data-table';

import { ColumnDef } from '@tanstack/react-table';
import { parseAsInteger, useQueryState } from 'nuqs';

interface ContentTableParams<TData, TValue> {
  data: TData[];
  totalItems: number;
  columns: ColumnDef<TData, TValue>[];
  scrollable?: boolean;
}

export function ContentTable<TData, TValue>({
  data,
  totalItems,
  columns,
  scrollable,
}: ContentTableParams<TData, TValue>) {
  const [pageSize] = useQueryState('perPage', parseAsInteger.withDefault(20));

  const pageCount = Math.ceil(totalItems / pageSize);

  const { table } = useDataTable({
    data, // content data
    columns, // content columns
    pageCount: pageCount,
    shallow: false, //Setting to false triggers a network request with the updated querystring.
    debounceMs: 500
  });

  return (
    <DataTable table={table} scrollable={scrollable}>
      <DataTableToolbar table={table} />
    </DataTable>
  );
}
