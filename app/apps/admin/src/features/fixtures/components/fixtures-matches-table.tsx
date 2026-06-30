'use client';

import { ContentTable } from '@/features/products/components/product-tables';
import type { MatchRow } from './matches-columns';
import { matchesColumns } from './matches-columns';

type Props = {
  data: MatchRow[];
};

export default function FixturesMatchesTable({ data }: Props) {
  return (
    <ContentTable
      data={data}
      totalItems={data.length}
      columns={matchesColumns}
    />
  );
}

