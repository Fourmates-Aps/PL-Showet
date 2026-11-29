// Thin server-side client for the Mux Data API (https://api.mux.com/data/v1).
// Reuses the existing Mux Video REST credentials (MUX_TOKEN_ID / MUX_TOKEN_SECRET).
// Mux Data must be enabled on the account AND the players must be instrumented
// (mux-embed / mux-data-react-native-video) before any data appears here.

// Dedicated Mux Data API access tokens (read-only reporting), falling back to
// the Video API tokens if the Data-specific ones aren't set.
const MUX_TOKEN_ID = process.env.MUX_DATA_TOKEN_ID || process.env.MUX_TOKEN_ID;
const MUX_TOKEN_SECRET = process.env.MUX_DATA_TOKEN_SECRET || process.env.MUX_TOKEN_SECRET;
const BASE = 'https://api.mux.com/data/v1';

// Any valid metric id works for the overall/breakdown/timeseries calls — the
// view/watch-time aggregates we read come back alongside every metric.
const METRIC = 'video_startup_time';

export const muxDataConfigured = !!(MUX_TOKEN_ID && MUX_TOKEN_SECRET);

type Params = Record<string, string | string[]>;

async function muxGet<T>(path: string, params: Params): Promise<T> {
  const url = new URL(BASE + path);
  for (const [k, v] of Object.entries(params)) {
    if (Array.isArray(v)) v.forEach((x) => url.searchParams.append(k, x));
    else url.searchParams.set(k, v);
  }
  const token = Buffer.from(`${MUX_TOKEN_ID}:${MUX_TOKEN_SECRET}`).toString('base64');
  const res = await fetch(url.toString(), {
    headers: { Authorization: `Basic ${token}` },
    cache: 'no-store'
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Mux Data ${res.status}: ${text.slice(0, 300)}`);
  }
  return (await res.json()) as T;
}

/** Mux uses `timeframe[]=30:days`, or two unix-second bounds. */
const timeframe = (days: number): Params => ({ 'timeframe[]': `${days}:days` });

interface OverallResponse {
  data: { value: number | null; total_views?: number; total_watch_time?: number };
}
interface BreakdownResponse {
  data: { field: string; views: number; total_watch_time: number; value: number | null }[];
}
interface TimeseriesResponse {
  // rows are [timestamp, metric_value, views]
  data: [string, number | null, number][];
}

export async function getOverall(days: number) {
  const r = await muxGet<OverallResponse>(`/metrics/${METRIC}/overall`, timeframe(days));
  return {
    totalViews: r.data.total_views ?? 0,
    totalWatchTimeMs: r.data.total_watch_time ?? 0
  };
}

/** The headline `value` of any metric (e.g. unique_viewers → count,
 *  video_startup_time → ms, *_percentage → fraction). Null when unavailable. */
export async function getMetricValue(metric: string, days: number): Promise<number | null> {
  const r = await muxGet<{ data: { value: number | null } }>(`/metrics/${metric}/overall`, timeframe(days));
  return r.data?.value ?? null;
}

export async function getBreakdown(groupBy: string, days: number, limit = 12) {
  const r = await muxGet<BreakdownResponse>(`/metrics/${METRIC}/breakdown`, {
    ...timeframe(days),
    group_by: groupBy,
    order_by: 'views',
    order_direction: 'desc',
    limit: String(limit)
  });
  return r.data.map((d) => ({
    label: d.field ?? '—',
    views: d.views ?? 0,
    watchTimeMs: d.total_watch_time ?? 0
  }));
}

export async function getViewsTimeseries(days: number) {
  const r = await muxGet<TimeseriesResponse>(`/metrics/${METRIC}/timeseries`, timeframe(days));
  return r.data.map(([ts, , views]) => ({ date: ts, views: views ?? 0 }));
}
