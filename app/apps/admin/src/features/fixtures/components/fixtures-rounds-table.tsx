'use client';

import { ContentTable } from '@/features/products/components/product-tables';
import type { RoundRow } from './rounds-columns';
import { roundsColumns } from './rounds-columns';

type Props = {
  data: RoundRow[];
};

export default function FixturesRoundsTable({ data }: Props) {
  return (
    <ContentTable
      data={data}
      totalItems={data.length}
      columns={roundsColumns}
    />
  );
}


