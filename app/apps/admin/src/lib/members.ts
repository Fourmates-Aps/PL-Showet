import type { MemberStatsResponse } from '@/app/api/members/stats/route';
import type { RevenueResponse } from '@/app/api/members/revenue/route';

export type { MemberStatsResponse, TeamStat } from '@/app/api/members/stats/route';
export type { RevenueResponse } from '@/app/api/members/revenue/route';

async function getJson<T>(path: string): Promise<T> {
  const isServer = typeof window === 'undefined';
  let url = path;
  const fetchOptions: RequestInit = { cache: 'no-store' };

  if (isServer) {
    const { headers, cookies } = await import('next/headers');
    const h = await headers();
    const host = h.get('x-forwarded-host') || h.get('host') || 'localhost:3000';
    const proto = h.get('x-forwarded-proto') || 'http';
    url = `${proto}://${host}${path}`;
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((c) => `${c.name}=${c.value}`)
      .join('; ');
    fetchOptions.headers = { cookie: cookieHeader };
  }

  const response = await fetch(url, fetchOptions);
  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(text || `Failed to fetch ${path}`);
  }
  const result: { success?: boolean; data?: T; error?: string } = await response.json();
  if (result?.success === false || !result.data) {
    throw new Error(result.error || `Failed to fetch ${path}`);
  }
  return result.data;
}

export const getMemberStats = () => getJson<MemberStatsResponse>('/api/members/stats');
export const getMembershipRevenue = () => getJson<RevenueResponse>('/api/members/revenue');
