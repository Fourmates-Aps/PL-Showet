'use client';

import { useEffect, useState } from 'react';
import { getCollectionsFromTable, type PublicContentRow } from '@/lib/content';
import { ContentTable } from './product-tables';
import { getColumns } from './product-tables/columns';
import { ErrorBoundary } from '@/components/ui/error-boundary';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';

interface ContentListingWrapperProps {
  data: PublicContentRow[];
  totalItems: number;
}

export default function ContentListingWrapper({ data, totalItems }: ContentListingWrapperProps) {
  const [collections, setCollections] = useState<Array<{ id: string; name: string; description?: string }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchCollections() {
      try {
        const collectionsData = await getCollectionsFromTable();
        setCollections(collectionsData);
      } catch (error) {
        console.error('Failed to fetch collections:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchCollections();
  }, []);

  if (loading) {
    return <DataTableSkeleton columnCount={8} rowCount={5} filterCount={3} />;
  }

  // Transform collections data for column options
  const collectionOptions = collections.map(collection => ({
    value: collection.id,
    label: collection.name || 'Unknown'
  }));

  // Generate columns with dynamic collection options
  const dynamicColumns = getColumns(collectionOptions);

  return (
    <ContentTable
      data={data}
      totalItems={totalItems}
      columns={dynamicColumns}
    />
  );
}