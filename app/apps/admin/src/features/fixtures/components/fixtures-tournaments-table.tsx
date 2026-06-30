'use client';

import { ContentTable } from '@/features/products/components/product-tables';
import type { ColumnDef } from '@tanstack/react-table';
import {
  fixturesTournamentsColumns,
  type FixturesTournamentRow
} from './fixtures-tournaments-columns';

type Props = {
  data: FixturesTournamentRow[];
};

export type { FixturesTournamentRow };

export default function FixturesTournamentsTable({ data }: Props) {
  return (
    <ContentTable<FixturesTournamentRow, unknown>
      data={data}
      totalItems={data.length}
      columns={
        fixturesTournamentsColumns as ColumnDef<FixturesTournamentRow, unknown>[]
      }
    />
  );
}


