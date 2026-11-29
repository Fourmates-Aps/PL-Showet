import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { getBreakdown, getMetricValue, getOverall, getViewsTimeseries, muxDataConfigured } from '@/lib/mux-data';

// Server-only data layer for the Podcast Stats page. Called directly from the
// server component — no HTTP self-call, so there is no host-header/cookie
// forwarding (avoids SSRF). The page itself is behind the dashboard's Clerk auth.

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error('Missing Supabase environment variables');
}

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

// ── Catalogue ─────────────────────────────────────────────
export interface CatalogueBreakdown {
  label: string;
  count: number;
}

export interface PodcastCatalogueResponse {
  totalEpisodes: number;
  audio: number;
  video: number;
  premium: number;
  free: number;
  published: number;
  hidden: number;
  featured: number;
  withPreview: number;
  totalHours: number;
  byCollection: CatalogueBreakdown[];
  bySeason: CatalogueBreakdown[];
  publishCadence: { month: string; count: number }[];
}

type ContentRow = {
  content_type: string | null;
  collection: string | null;
  created_at: string | null;
  duration: number | null;
  season: number | null;
  premium: boolean | null;
  published: boolean | null;
  hidden: boolean | null;
  featured: boolean | null;
  preview_playback_id: string | null;
};

export async function getPodcastCatalogue(): Promise<PodcastCatalogueResponse> {
  const { data: rows, error } = await supabaseAdmin
    .from('content')
    .select(
      'content_type, collection, created_at, duration, season, premium, published, hidden, featured, preview_playback_id'
    )
    .eq('type', 'Episode')
    .returns<ContentRow[]>();

  if (error) throw new Error(`Failed to read content: ${error.message}`);
  const episodes = rows ?? [];

  const { data: collections } = await supabaseAdmin.from('collections').select('id, name');
  const collectionName = new Map((collections ?? []).map((c) => [c.id as string, (c.name as string) ?? c.id]));

  const byCollectionMap = new Map<string, number>();
  const bySeasonMap = new Map<string, number>();
  const cadenceMap = new Map<string, number>();

  let audio = 0;
  let video = 0;
  let premium = 0;
  let published = 0;
  let hidden = 0;
  let featured = 0;
  let withPreview = 0;
  let totalSeconds = 0;

  for (const r of episodes) {
    if (r.content_type === 'Audio') audio++;
    else video++;
    if (r.premium) premium++;
    if (r.published) published++;
    if (r.hidden) hidden++;
    if (r.featured) featured++;
    if (r.preview_playback_id) withPreview++;
    totalSeconds += r.duration ?? 0;

    const col = r.collection ? collectionName.get(r.collection) ?? r.collection : 'Uden serie';
    byCollectionMap.set(col, (byCollectionMap.get(col) ?? 0) + 1);

    const season = r.season != null ? `Sæson ${r.season}` : 'Uden sæson';
    bySeasonMap.set(season, (bySeasonMap.get(season) ?? 0) + 1);

    if (r.created_at) {
      const key = r.created_at.slice(0, 7);
      cadenceMap.set(key, (cadenceMap.get(key) ?? 0) + 1);
    }
  }

  const byCollection = Array.from(byCollectionMap.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 12);

  const bySeason = Array.from(bySeasonMap.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);

  const publishCadence: { month: string; count: number }[] = [];
  const now = new Date();
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    publishCadence.push({ month: key, count: cadenceMap.get(key) ?? 0 });
  }

  return {
    totalEpisodes: episodes.length,
    audio,
    video,
    premium,
    free: episodes.length - premium,
    published,
    hidden,
    featured,
    withPreview,
    totalHours: Math.round(totalSeconds / 360) / 10,
    byCollection,
    bySeason,
    publishCadence
  };
}

// ── Engagement (Mux Data) ─────────────────────────────────
type Slice = { label: string; views: number };

export interface PodcastEngagementResponse {
  available: boolean;
  note?: string;
  days: number;
  totalViews: number;
  totalWatchHours: number;
  avgListenMinutes: number;
  uniqueViewers: number | null;
  viewsPerViewer: number | null;
  avgStartupSec: number | null; // time-to-first-frame
  rebufferPct: number | null; // % of time spent rebuffering
  failurePct: number | null; // playback failure rate
  topEpisodes: { label: string; views: number; watchHours: number }[];
  byMembership: Slice[];
  byPlatform: Slice[]; // web vs native
  byOs: Slice[];
  byCountry: Slice[];
  byContentType: Slice[]; // Audio vs Video (actual plays)
  bySeries: Slice[];
  viewsOverTime: { date: string; views: number }[];
}

const emptyEngagement = (days: number, note?: string): PodcastEngagementResponse => ({
  available: false,
  note,
  days,
  totalViews: 0,
  totalWatchHours: 0,
  avgListenMinutes: 0,
  uniqueViewers: null,
  viewsPerViewer: null,
  avgStartupSec: null,
  rebufferPct: null,
  failurePct: null,
  topEpisodes: [],
  byMembership: [],
  byPlatform: [],
  byOs: [],
  byCountry: [],
  byContentType: [],
  bySeries: [],
  viewsOverTime: []
});

const platformLabel = (p: string) =>
  p === 'pl-showet-web' ? 'Web' : p === 'pl-showet-native' ? 'App' : p || '—';
const membershipLabel = (m: string) => (m === 'member' ? 'Medlemmer' : m === 'free' ? 'Gratis' : m || '—');

export async function getPodcastEngagement(days = 30): Promise<PodcastEngagementResponse> {
  const window = Math.min(90, Math.max(1, days || 30));
  if (!muxDataConfigured) return emptyEngagement(window, 'Mux-credentials mangler i admin-miljøet.');

  try {
    const [
      overall,
      uniqueViewers,
      startupMs,
      rebufferPct,
      failurePct,
      topEpisodes,
      membership,
      platform,
      os,
      country,
      contentType,
      series,
      timeseries
    ] = await Promise.all([
      getOverall(window),
      getMetricValue('unique_viewers', window),
      getMetricValue('video_startup_time', window),
      getMetricValue('rebuffer_percentage', window),
      getMetricValue('playback_failure_percentage', window),
      getBreakdown('video_title', window, 10),
      getBreakdown('custom_1', window, 5),
      getBreakdown('player_name', window, 5),
      getBreakdown('operating_system', window, 6),
      getBreakdown('country', window, 8),
      getBreakdown('video_content_type', window, 3),
      getBreakdown('video_series', window, 8),
      getViewsTimeseries(window)
    ]);

    const toHours = (ms: number) => Math.round(ms / 360000) / 10;
    const pct = (v: number | null) => (v == null ? null : Math.round(v * 1000) / 10); // fraction → %
    const slice = (rows: { label: string; views: number }[], map?: (l: string) => string) =>
      rows.map((r) => ({ label: map ? map(r.label) : r.label, views: r.views }));

    return {
      available: true,
      days: window,
      totalViews: overall.totalViews,
      totalWatchHours: toHours(overall.totalWatchTimeMs),
      avgListenMinutes:
        overall.totalViews > 0 ? Math.round(overall.totalWatchTimeMs / overall.totalViews / 6000) / 10 : 0,
      uniqueViewers: uniqueViewers != null ? Math.round(uniqueViewers) : null,
      viewsPerViewer:
        uniqueViewers && uniqueViewers > 0 ? Math.round((overall.totalViews / uniqueViewers) * 10) / 10 : null,
      avgStartupSec: startupMs != null ? Math.round(startupMs / 100) / 10 : null,
      rebufferPct: pct(rebufferPct),
      failurePct: pct(failurePct),
      topEpisodes: topEpisodes.map((e) => ({ label: e.label, views: e.views, watchHours: toHours(e.watchTimeMs) })),
      byMembership: slice(membership, membershipLabel),
      byPlatform: slice(platform, platformLabel),
      byOs: slice(os),
      byCountry: slice(country),
      byContentType: slice(contentType),
      bySeries: slice(series),
      viewsOverTime: timeseries
    };
  } catch (err) {
    // Handled, not fatal — the page renders an empty state. Common causes: the
    // Mux access token lacks "Mux Data" read permission, Mux Data isn't enabled
    // on the plan, or the players aren't instrumented yet (no data collected).
    console.warn('[podcast-stats] Mux Data unavailable:', err instanceof Error ? err.message : err);
    const msg =
      err instanceof Error && err.message.includes('401')
        ? 'Mux-tokenet mangler “Mux Data”-adgang.'
        : 'Ingen Mux Data endnu — afspillerne skal instrumenteres først.';
    return emptyEngagement(window, msg);
  }
}
