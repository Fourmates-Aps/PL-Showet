import { createClient } from '@supabase/supabase-js';

export type DrawRow = {
  user_id: string;
  type: string;
  created_at: string;
  full_name: string | null;
  fan_of: string | null;
  email: string | null;
};

export type DrawsFilters = {
  page?: number;
  limit?: number;
  sorting?: Array<{ id: string; desc: boolean }>;
};

export type DrawsResponse = {
  draws: DrawRow[];
  total: number;
  page: number;
  limit: number;
};

export async function getDraws(filters: DrawsFilters = {}): Promise<DrawsResponse> {
  const { page = 1, limit = 10, sorting } = filters;
  const offset = (page - 1) * limit;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const serviceKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  
  if (!supabaseUrl || !serviceKey) {
    throw new Error('Missing Supabase environment variables');
  }

  const admin = createClient(supabaseUrl, serviceKey);

  let query = admin
    .from('draws')
    .select('user_id, type, email, created_at, profiles!inner(full_name, fan_of)', { count: 'exact' });

  // Apply sorting
  if (sorting && sorting.length > 0) {
    const sort = sorting[0];
    const column = sort.id;
    query = query.order(column, { ascending: !sort.desc });
  } else {
    query = query.order('created_at', { ascending: false });
  }

  // Apply pagination
  query = query.range(offset, offset + limit - 1);

  const { data, error, count } = await query;

  if (error) {
    console.error('Failed to fetch draws:', error);
    throw new Error(error.message);
  }

  // Combine the data
  const rows: DrawRow[] = (data || []).map((d: any) => ({
    user_id: d.user_id,
    type: d.type,
    created_at: d.created_at,
    full_name: d.profiles?.full_name || null,
    fan_of: d.profiles?.fan_of || null,
    email: d.email || null
  }));

  return {
    draws: rows,
    total: count || 0,
    page,
    limit
  };
}


