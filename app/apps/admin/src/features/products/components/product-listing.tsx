import { searchParamsCache } from '@/lib/searchparams';
import { getContent, type ContentFilters } from '@/lib/content';
import ContentListingWrapper from './content-listing-wrapper';
import { ErrorBoundary } from '@/components/ui/error-boundary';

type ContentListingPage = {};

export default async function ContentListingPage({}: ContentListingPage) {
  // Get search params from cache
  const page = searchParamsCache.get('page');
  const search = searchParamsCache.get('title') || searchParamsCache.get('name'); // Support both title and legacy name
  const pageLimit = searchParamsCache.get('perPage');
  const contentTypeFilter = searchParamsCache.get('content_type');
  const displayTypeFilter = searchParamsCache.get('type');
  const collectionFilter = searchParamsCache.get('collection');
  const sortParams = searchParamsCache.get('sort');
  
  // Legacy support
  const categories = searchParamsCache.get('category');

  // Debug logging for search and sort
  if (search) {
    console.log('Search term:', search);
  }
  if (sortParams && sortParams.length > 0) {
    console.log('Sort params:', sortParams);
  }

  // Build filters for content query
  const filters: ContentFilters = {
    page: page || 1,
    limit: pageLimit || 10,
    ...(search && { search }),
    ...(sortParams && sortParams.length > 0 && { sorting: sortParams }),
    ...(contentTypeFilter && { 
      content_type: contentTypeFilter.includes(',') 
        ? contentTypeFilter.split(',').filter(Boolean)
        : contentTypeFilter.split('.').filter(Boolean)
    }),
    ...(displayTypeFilter && { 
      display_type: displayTypeFilter.includes(',')
        ? displayTypeFilter.split(',').filter(Boolean) 
        : displayTypeFilter.split('.').filter(Boolean)
    }),
    ...(collectionFilter && { 
      collection: collectionFilter.includes(',')
        ? collectionFilter.split(',').filter(Boolean)
        : collectionFilter.split('.').filter(Boolean)
    }),
    // Legacy categories fallback
    ...(categories && { 
      content_type: categories.includes(',')
        ? categories.split(',').filter(Boolean)
        : categories.split('.').filter(Boolean)
    })
  };

  try {
    // Fetch content from Supabase
    const { content, total } = await getContent(filters);

    return (
      <ContentListingWrapper
        data={content}
        totalItems={total}
      />
    );
  } catch (error) {
    console.error('Failed to fetch content:', error);
    
    // Return error boundary component
    return (
      <ErrorBoundary 
        error={error instanceof Error ? error : new Error('Failed to load content')}
      />
    );
  }
}
