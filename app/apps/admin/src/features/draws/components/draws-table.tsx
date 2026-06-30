'use client';

import { ContentTable } from '@/features/products/components/product-tables';
import type { DrawRow } from '@/lib/draws';
import { drawsColumns } from './draws-columns';

type Props = {
  data: DrawRow[];
  totalItems: number;
};

export default function DrawsTable({ data, totalItems }: Props) {
  return (
    <ContentTable
      data={data}
      totalItems={totalItems}
      columns={drawsColumns}
    />
  );
}


