import {
  createSearchParamsCache,
  createSerializer,
  parseAsInteger,
  parseAsString
} from 'nuqs/server';
import { getSortingStateParser } from '@/lib/parsers';

// Define sortable column IDs for the content table
const sortableColumnIds = new Set(['title', 'content_type', 'type', 'duration', 'episode', 'season', 'created_at']);

export const searchParams = {
  page: parseAsInteger.withDefault(1),
  perPage: parseAsInteger.withDefault(20),
  title: parseAsString, // Search by title
  content_type: parseAsString,
  type: parseAsString,
  collection: parseAsString, // Collection filter
  sort: getSortingStateParser(sortableColumnIds).withDefault([]),
  // Legacy fields for backwards compatibility
  name: parseAsString,
  gender: parseAsString,
  category: parseAsString
  // advanced filter
  // filters: getFiltersStateParser().withDefault([]),
  // joinOperator: parseAsStringEnum(['and', 'or']).withDefault('and')
};

export const searchParamsCache = createSearchParamsCache(searchParams);
export const serialize = createSerializer(searchParams);
