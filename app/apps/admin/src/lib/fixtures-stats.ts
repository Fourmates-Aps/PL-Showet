import type { FixturesStatsResponse } from '@/app/api/fixtures/stats/route';

export type { FixturesStatsResponse, FixturesRoundStat } from '@/app/api/fixtures/stats/route';

export async function getFixturesStats(): Promise<FixturesStatsResponse> {
  const isServer = typeof window === 'undefined';
  let url = '/api/fixtures/stats';
  const fetchOptions: RequestInit = { cache: 'no-store' };

  if (isServer) {
    const { headers, cookies } = await import('next/headers');
    const h = await headers();
    const host = h.get('x-forwarded-host') || h.get('host') || 'localhost:3000';
    const proto = h.get('x-forwarded-proto') || 'http';
    url = `${proto}://${host}/api/fixtures/stats`;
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
    throw new Error(text || 'Failed to fetch fixtures stats');
  }
  const result: { success?: boolean; data?: FixturesStatsResponse; error?: string } =
    await response.json();
  if (result?.success === false || !result.data) {
    throw new Error(result.error || 'Failed to fetch fixtures stats');
  }
  return result.data;
}
