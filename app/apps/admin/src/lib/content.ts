import { supabase } from '@/utils/supabase';
import { publicContentRowSchema } from 'auth/supabase/database.schemas';
import { z } from 'zod';

export type PublicContentRow = z.infer<typeof publicContentRowSchema> & {
  // Not yet in the generated schema (`packages/auth/supabase/database.schemas.ts`) —
  // migration/types for these two columns aren't applied everywhere yet. Preserved
  // manually below so `publicContentRowSchema.parse()`'s strip mode doesn't silently
  // drop them from rows read out of the DB.
  preview_seconds?: number;
  preview_playback_id?: string | null;
};

/**
 * `publicContentRowSchema` has no `preview_seconds`/`preview_playback_id` fields and
 * no `.passthrough()`, so Zod's default `.parse()` strips those columns from any row
 * that has them. Re-attach them from the raw DB row after validation so callers (the
 * content form) actually see the stored value instead of always falling back to 0/null
 * and re-writing that fallback on every save.
 */
function withPreviewFields<T extends Record<string, unknown>>(
  parsed: T,
  raw: Record<string, unknown>
): T & { preview_seconds?: number; preview_playback_id?: string | null } {
  return {
    ...parsed,
    preview_seconds: (raw as any)?.preview_seconds ?? 0,
    preview_playback_id: (raw as any)?.preview_playback_id ?? null
  };
}

export interface ContentFilters {
  page?: number;
  limit?: number;
  search?: string;
  content_type?: string[];
  display_type?: string[];
  collection?: string[];
  featured?: boolean;
  published?: boolean;
  hidden?: boolean;
  sorting?: Array<{ id: string; desc: boolean }>;
}

export interface ContentResponse {
  content: PublicContentRow[];
  total: number;
  page: number;
  limit: number;
}

/**
 * Fetch content from Supabase with pagination and filtering
 */
export async function getContent(filters: ContentFilters = {}): Promise<ContentResponse> {
  const {
    page = 1,
    limit = 10,
    search,
    content_type,
    display_type,
    collection,
    featured,
    published,
    hidden,
    sorting
  } = filters;

  // Calculate offset for pagination
  const offset = (page - 1) * limit;

  // Start building the query
  let query = supabase
    .from('content')
    .select('*', { count: 'exact' });

  // Add filters
  if (search) {
    query = query.or(`title.ilike.%${search}%,description.ilike.%${search}%`);
  }

  if (content_type && content_type.length > 0) {
    query = query.in('content_type', content_type);
  }

  if (display_type && display_type.length > 0) {
    query = query.in('type', display_type);
  }

  if (collection && collection.length > 0) {
    query = query.in('collection', collection);
  }

  if (typeof featured === 'boolean') {
    query = query.eq('featured', featured);
  }

  if (typeof published === 'boolean') {
    query = query.eq('published', published);
  }

  if (typeof hidden === 'boolean') {
    query = query.eq('hidden', hidden);
  }

  // Add sorting
  if (sorting && sorting.length > 0) {
    // Apply each sort parameter
    sorting.forEach((sort, index) => {
      // Map column IDs to database field names
      const columnMapping: Record<string, string> = {
        'title': 'title',
        'content_type': 'content_type',
        'type': 'type',
        'duration': 'duration',
        'episode': 'episode',
        'season': 'season',
        'created_at': 'created_at'
      };
      
      const dbField = columnMapping[sort.id] || sort.id;
      
      if (index === 0) {
        // First sort - use primary ordering
        query = query.order(dbField, { ascending: !sort.desc });
      } else {
        // Additional sorts - use secondary ordering
        query = query.order(dbField, { ascending: !sort.desc });
      }
    });
  } else {
    // Default ordering by created_at desc
    query = query.order('created_at', { ascending: false });
  }

  // Add pagination
  query = query.range(offset, offset + limit - 1);

  const { data, error, count } = await query;

  if (error) {
    console.error('Error fetching content:', error);
    throw new Error(`Failed to fetch content: ${error.message}`);
  }

  // Parse and validate the data using the schema, then re-attach preview_seconds /
  // preview_playback_id (stripped by the schema — see withPreviewFields above).
  const parsedContent = publicContentRowSchema.array().parse(data || []);
  const rawRows = (data || []) as Record<string, unknown>[];
  const content = parsedContent.map((row, i) => withPreviewFields(row, rawRows[i] ?? {}));

  return {
    content,
    total: count || 0,
    page,
    limit
  };
}

/**
 * Get a single content item by ID
 */
export async function getContentById(id: number): Promise<PublicContentRow | null> {
  const { data, error } = await supabase
    .from('content')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      // No rows returned
      return null;
    }
    console.error('Error fetching content by ID:', error);
    throw new Error(`Failed to fetch content: ${error.message}`);
  }

  // Parse and validate the data using the schema, then re-attach preview_seconds /
  // preview_playback_id (stripped by the schema — see withPreviewFields above).
  const parsed = publicContentRowSchema.parse(data);
  return withPreviewFields(parsed, data as Record<string, unknown>);
}

/**
 * Get all unique collections for filtering
 */
export async function getCollections(): Promise<string[]> {
  const { data, error } = await supabase
    .from('content')
    .select('collection')
    .not('collection', 'is', null);

  if (error) {
    console.error('Error fetching collections:', error);
    throw new Error(`Failed to fetch collections: ${error.message}`);
  }

  // Extract unique collection values
  const collections = Array.from(
    new Set(data.map(item => item.collection).filter(Boolean))
  ) as string[];

  return collections.sort();
}

/**
 * Get all collections from the collections table
 */
export async function getCollectionsFromTable(): Promise<Array<{ id: string; name: string; description?: string }>> {
  const { data, error } = await supabase
    .from('collections')
    .select('id, name, description')
    .not('name', 'is', null)
    .order('name');

  if (error) {
    console.error('Error fetching collections from table:', error);
    throw new Error(`Failed to fetch collections: ${error.message}`);
  }

  return data || [];
}

/**
 * Create or update content using server-side API route
 */
export async function upsertContent(contentData: Partial<PublicContentRow>): Promise<PublicContentRow> {
  const response = await fetch('/api/content', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(contentData),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || 'Failed to save content');
  }

  const result = await response.json();
  
  if (!result.success) {
    throw new Error(result.error || 'Failed to save content');
  }

  return result.data;
}

/**
 * Delete content using server-side API route
 */
export async function deleteContent(id: number): Promise<void> {
  const response = await fetch(`/api/content?id=${id}`, {
    method: 'DELETE',
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || 'Failed to delete content');
  }

  const result = await response.json();
  
  if (!result.success) {
    throw new Error(result.message || 'Failed to delete content');
  }
}
