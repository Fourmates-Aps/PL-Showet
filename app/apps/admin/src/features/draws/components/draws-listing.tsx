import { searchParamsCache } from '@/lib/searchparams';
import { getDraws, type DrawsFilters } from '@/lib/draws';
import DrawsTable from './draws-table';
import { ErrorBoundary } from '@/components/ui/error-boundary';

export default async function DrawsListing() {
  const page = searchParamsCache.get('page');
  const pageLimit = searchParamsCache.get('perPage');
  const sortParams = searchParamsCache.get('sort');

  const filters: DrawsFilters = {
    page: page || 1,
    limit: pageLimit || 20,
    ...(sortParams && sortParams.length > 0 && { sorting: sortParams })
  };

  try {
    const { draws, total } = await getDraws(filters);

    return <DrawsTable data={draws} totalItems={total} />;
  } catch (error) {
    console.error('Failed to fetch draws:', error);
    return (
      <ErrorBoundary
        error={error instanceof Error ? error : new Error('Failed to load draws')}
      />
    );
  }
}



