export interface NotificationLog {
  id: number;
  created_at: string;
  sent: number;
  errors: number;
  type: string;
}

export interface NotificationsResponse {
  logs: NotificationLog[];
  total: number;
}

// Payload schema validation (rows in payload array)
import { z } from 'zod';
export const notificationPayloadItemSchema = z.object({
  to: z.string(),
  body: z.string(),
  title: z.string(),
  data: z.string().optional().nullable()
});
export const notificationPayloadSchema = z.array(notificationPayloadItemSchema);
export const notificationLogWithPayloadSchema = z.object({
  id: z.number(),
  created_at: z.string(),
  sent: z.number(),
  errors: z.number(),
  type: z.string(),
  payload: notificationPayloadSchema.optional().nullable()
});
export type NotificationPayloadItem = z.infer<typeof notificationPayloadItemSchema>;
export type NotificationLogWithPayload = z.infer<typeof notificationLogWithPayloadSchema>;

export async function getNotificationsLogs(): Promise<NotificationsResponse> {
  const isServer = typeof window === 'undefined';
  let url = '/api/notifications';
  const fetchOptions: RequestInit = { cache: 'no-store' };

  if (isServer) {
    const { headers, cookies } = await import('next/headers');
    const h = await headers();
    const host = h.get('x-forwarded-host') || h.get('host') || 'localhost:3000';
    const proto = h.get('x-forwarded-proto') || 'http';
    url = `${proto}://${host}/api/notifications`;
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.getAll().map((c) => `${c.name}=${c.value}`).join('; ');
    fetchOptions.headers = {
      cookie: cookieHeader
    };
  }

  const response = await fetch(url, fetchOptions);

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(text || 'Failed to fetch notifications logs');
  }

  const result: {
    success?: boolean;
    data?: NotificationLog[];
    total?: number;
    page?: number;
    limit?: number;
    error?: string;
  } = await response.json();

  if (result?.success === false) {
    throw new Error(result.error || 'Failed to fetch notifications logs');
  }

  return {
    logs: result.data || [],
    total: result.total || 0
  };
}

export interface NotificationStats {
  donut: {
    members: number;
    nonMembers: number;
    total: number;
  };
  preferences: {
    new_episode: number;
    promotional: number;
    fixtures_new_round: number;
    fixtures_deadline: number;
    fixtures_before_match_start: number;
    fixtures_correct_result: number;
    fixtures_round_summary: number;
  };
}

export async function getNotificationStats(): Promise<NotificationStats> {
  const isServer = typeof window === 'undefined';
  let url = '/api/notifications/stats';
  const fetchOptions: RequestInit = { cache: 'no-store' };

  if (isServer) {
    const { headers, cookies } = await import('next/headers');
    const h = await headers();
    const host = h.get('x-forwarded-host') || h.get('host') || 'localhost:3000';
    const proto = h.get('x-forwarded-proto') || 'http';
    url = `${proto}://${host}/api/notifications/stats`;
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.getAll().map((c) => `${c.name}=${c.value}`).join('; ');
    fetchOptions.headers = {
      cookie: cookieHeader
    };
  }

  const response = await fetch(url, fetchOptions);

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(text || 'Failed to fetch notification stats');
  }

  const result: {
    success?: boolean;
    data?: NotificationStats;
    error?: string;
  } = await response.json();

  if (result?.success === false) {
    throw new Error(result.error || 'Failed to fetch notification stats');
  }

  return result.data || {
    donut: { members: 0, nonMembers: 0, total: 0 },
    preferences: {
      new_episode: 0,
      promotional: 0,
      fixtures_new_round: 0,
      fixtures_deadline: 0,
      fixtures_before_match_start: 0,
      fixtures_correct_result: 0,
      fixtures_round_summary: 0
    }
  };
}

export async function getNotificationLogById(id: number): Promise<NotificationLogWithPayload | null> {
  const isServer = typeof window === 'undefined';
  let url = `/api/notifications/${id}`;
  const fetchOptions: RequestInit = { cache: 'no-store' };

  if (isServer) {
    const { headers, cookies } = await import('next/headers');
    const h = await headers();
    const host = h.get('x-forwarded-host') || h.get('host') || 'localhost:3000';
    const proto = h.get('x-forwarded-proto') || 'http';
    url = `${proto}://${host}/api/notifications/${id}`;
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.getAll().map((c) => `${c.name}=${c.value}`).join('; ');
    fetchOptions.headers = {
      cookie: cookieHeader
    };
  }

  const response = await fetch(url, fetchOptions);

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(text || 'Failed to fetch notification log');
  }

  const result: {
    success?: boolean;
    data?: NotificationLogWithPayload;
    error?: string;
  } = await response.json();

  if (result?.success === false) {
    throw new Error(result.error || 'Failed to fetch notification log');
  }

  const parsed = notificationLogWithPayloadSchema.safeParse(result.data);
  if (!parsed.success) {
    throw new Error('Invalid notification log payload schema');
  }
  // Normalize payload to [] for convenience
  const normalized: NotificationLogWithPayload = {
    ...parsed.data,
    payload: parsed.data.payload ?? []
  };
  return normalized;
}


