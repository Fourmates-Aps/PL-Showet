'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { IconArrowLeft, IconAlertTriangle } from '@tabler/icons-react';
import { toast } from 'sonner';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { UserDetail, UserUpdate } from '@/features/users/types';

// Keep in sync with PROMO_DURATIONS in @/lib/revenuecat (server-only, not importable here).
const GRANT_DURATIONS: { value: string; label: string }[] = [
  { value: 'monthly', label: '1 måned' },
  { value: 'three_month', label: '3 måneder' },
  { value: 'six_month', label: '6 måneder' },
  { value: 'yearly', label: '1 år' },
  { value: 'lifetime', label: 'For evigt' },
];

const FIELDS: { key: keyof UserUpdate; label: string; type?: string }[] = [
  { key: 'full_name', label: 'Full name' },
  { key: 'public_name', label: 'Public name' },
  { key: 'username', label: 'Username' },
  { key: 'email', label: 'Email', type: 'email' },
  { key: 'fan_of', label: 'Favourite club (code)' },
  { key: 'birth_year', label: 'Birth year', type: 'number' },
];

const fmtDate = (d: string | null | undefined) =>
  d ? new Date(d).toLocaleDateString('da-DK', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';

type FormState = Record<string, string>;

const toForm = (p: UserDetail['profile']): FormState => ({
  full_name: p.full_name ?? '',
  public_name: p.public_name ?? '',
  username: p.username ?? '',
  email: p.email ?? '',
  fan_of: p.fan_of ?? '',
  birth_year: p.birth_year != null ? String(p.birth_year) : '',
});

export function UserDetailView({ id }: { id: string }) {
  const [detail, setDetail] = useState<UserDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>({});
  const [isMember, setIsMember] = useState(false);
  const [isLegacy, setIsLegacy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [duration, setDuration] = useState('yearly');
  const [granting, setGranting] = useState(false);

  const load = () => {
    setLoading(true);
    setError(null);
    fetch(`/api/users/${id}`, { cache: 'no-store' })
      .then(async (r) => {
        if (!r.ok) throw new Error(r.status === 403 ? 'Not authorised.' : r.status === 404 ? 'User not found.' : 'Failed to load user.');
        return (await r.json()) as UserDetail;
      })
      .then((d) => {
        setDetail(d);
        setForm(toForm(d.profile));
        setIsMember(d.profile.is_member);
        setIsLegacy(d.profile.is_legacy_member);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [id]);

  const membershipAction = async (payload: { action: 'grant'; duration: string } | { action: 'revoke' }) => {
    setGranting(true);
    try {
      const r = await fetch(`/api/users/${id}/membership`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(json.error || 'RevenueCat request failed');
      toast.success(payload.action === 'grant' ? 'Medlemskab tildelt' : 'Medlemskab trukket tilbage');
      load(); // refetch: updates is_member switch + live RC status
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Fejl');
    } finally {
      setGranting(false);
    }
  };

  const dirty = useMemo(() => {
    if (!detail) return false;
    const base = toForm(detail.profile);
    const fieldsChanged = Object.keys(base).some((k) => (base[k] ?? '') !== (form[k] ?? ''));
    return fieldsChanged || isMember !== detail.profile.is_member || isLegacy !== detail.profile.is_legacy_member;
  }, [detail, form, isMember, isLegacy]);

  const save = async () => {
    setSaving(true);
    const birth = form.birth_year === '' ? null : Number(form.birth_year);
    if (birth !== null && !Number.isFinite(birth)) {
      toast.error('Birth year must be a number.');
      setSaving(false);
      return;
    }
    const body: UserUpdate = {
      full_name: form.full_name || null,
      public_name: form.public_name || null,
      username: form.username || null,
      email: form.email || null,
      fan_of: form.fan_of || null,
      birth_year: birth,
      is_member: isMember,
      is_legacy_member: isLegacy,
    };
    try {
      const r = await fetch(`/api/users/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = await r.json();
      if (!r.ok) throw new Error(json?.error ?? 'Update failed.');
      toast.success('User updated.');
      // Re-read from the server so the view reflects the ACTUAL persisted DB state
      // (never an optimistic guess) — makes "did it save?" unambiguous.
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Update failed.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className='flex flex-col gap-4'>
        <Skeleton className='h-8 w-48' />
        <Skeleton className='h-64 w-full' />
        <Skeleton className='h-48 w-full' />
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className='flex flex-col gap-4'>
        <Link href='/dashboard/users' className='text-muted-foreground inline-flex items-center gap-1 text-sm'>
          <IconArrowLeft className='size-4' /> Back to users
        </Link>
        <div className='border-destructive/40 bg-destructive/5 text-destructive rounded-lg border p-6 text-sm'>
          {error ?? 'User not found.'}
        </div>
      </div>
    );
  }

  const p = detail.profile;
  const rc = detail.revenueCat;
  const name = p.full_name || p.public_name || p.username || 'Unnamed user';

  return (
    <div className='flex flex-col gap-6'>
      <div className='flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
        <div className='flex items-center gap-3'>
          <Link href='/dashboard/users' className='text-muted-foreground hover:text-foreground'>
            <IconArrowLeft className='size-5' />
          </Link>
          <Avatar className='size-11'>
            {p.avatar_url ? <AvatarImage src={p.avatar_url} alt='' /> : null}
            <AvatarFallback>{name.slice(0, 2).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div>
            <h2 className='text-xl font-semibold'>{name}</h2>
            <p className='text-muted-foreground font-mono text-xs'>{p.id}</p>
          </div>
        </div>
        <Button onClick={save} disabled={!dirty || saving}>
          {saving ? 'Saving…' : 'Save changes'}
        </Button>
      </div>

      <div className='grid gap-6 lg:grid-cols-2'>
        {/* Profile (editable) */}
        <Card>
          <CardHeader>
            <CardTitle>Profile</CardTitle>
            <CardDescription>Edit the user&apos;s account details.</CardDescription>
          </CardHeader>
          <CardContent className='grid gap-4 sm:grid-cols-2'>
            {FIELDS.map((f) => (
              <div key={f.key} className='flex flex-col gap-1.5'>
                <Label htmlFor={f.key}>{f.label}</Label>
                <Input
                  id={f.key}
                  type={f.type ?? 'text'}
                  value={form[f.key] ?? ''}
                  onChange={(e) => setForm((prev) => ({ ...prev, [f.key]: e.target.value }))}
                />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Membership */}
        <Card>
          <CardHeader>
            <CardTitle>Membership</CardTitle>
            <CardDescription>Access flags read across the app.</CardDescription>
          </CardHeader>
          <CardContent className='flex flex-col gap-4'>
            <div className='flex items-center justify-between'>
              <div>
                <p className='font-medium'>RevenueCat member</p>
                <p className='text-muted-foreground text-xs'>profiles.is_member</p>
              </div>
              <Switch checked={isMember} onCheckedChange={setIsMember} />
            </div>
            <div className='flex items-center justify-between'>
              <div>
                <p className='font-medium'>Legacy member</p>
                <p className='text-muted-foreground text-xs'>profiles.is_legacy_member (Frisbii)</p>
              </div>
              <Switch checked={isLegacy} onCheckedChange={setIsLegacy} />
            </div>

            <div className='bg-muted/40 text-muted-foreground flex gap-2 rounded-md border p-3 text-xs'>
              <IconAlertTriangle className='mt-0.5 size-4 shrink-0 text-amber-500' />
              <span>
                Manually toggling <strong>is_member</strong> is a temporary override — the nightly RevenueCat sync will
                reset it unless the user actually holds an entitlement. For a durable comp, grant a RevenueCat
                promotional entitlement instead.
              </span>
            </div>

            <Separator />

            <div>
              <p className='mb-1 text-sm font-medium'>Live RevenueCat status</p>
              {!rc.available ? (
                <p className='text-muted-foreground text-sm'>Unavailable (REVENUECAT_API_KEY not configured).</p>
              ) : rc.active ? (
                <div className='flex flex-col gap-1 text-sm'>
                  <div className='flex items-center gap-2'>
                    <Badge>Active</Badge>
                    {rc.unsubscribeDetectedAt ? (
                      <Badge variant='secondary'>Cancelled — access until expiry</Badge>
                    ) : (
                      <Badge variant='outline'>Renewing</Badge>
                    )}
                  </div>
                  <p className='text-muted-foreground'>
                    {rc.store ? `${rc.store} · ` : ''}Expires {fmtDate(rc.expiresDate)}
                  </p>
                </div>
              ) : (
                <p className='text-muted-foreground text-sm'>No active entitlement.</p>
              )}
            </div>

            <Separator />

            <div>
              <p className='mb-1 text-sm font-medium'>Grant membership (comp)</p>
              <p className='text-muted-foreground mb-2 text-xs'>
                Grants a durable <strong>pl_klubben</strong> promotional entitlement in RevenueCat and sets the member
                active immediately — no need to open the RevenueCat dashboard.
              </p>
              <div className='flex flex-wrap items-center gap-2'>
                <Select value={duration} onValueChange={setDuration}>
                  <SelectTrigger className='w-40'>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {GRANT_DURATIONS.map((d) => (
                      <SelectItem key={d.value} value={d.value}>
                        {d.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button disabled={granting} onClick={() => membershipAction({ action: 'grant', duration })}>
                  {granting ? 'Arbejder…' : 'Tildel'}
                </Button>
                {rc.active && (
                  <Button variant='outline' disabled={granting} onClick={() => membershipAction({ action: 'revoke' })}>
                    Fjern promo
                  </Button>
                )}
              </div>
              {!rc.available && (
                <p className='text-muted-foreground mt-2 text-xs'>REVENUECAT_API_KEY ikke konfigureret — tildeling er deaktiveret.</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Legacy subscription */}
        <Card>
          <CardHeader>
            <CardTitle>Subscription (legacy / Frisbii)</CardTitle>
          </CardHeader>
          <CardContent>
            {detail.legacy ? (
              <dl className='grid grid-cols-2 gap-y-3 text-sm'>
                <dt className='text-muted-foreground'>State</dt>
                <dd className='text-right font-medium'>{detail.legacy.state ?? '—'}</dd>
                <dt className='text-muted-foreground'>Renewing</dt>
                <dd className='text-right font-medium'>{detail.legacy.renewing ? 'Yes' : 'No'}</dd>
                <dt className='text-muted-foreground'>Started</dt>
                <dd className='text-right font-medium'>{fmtDate(detail.legacy.start_date)}</dd>
                <dt className='text-muted-foreground'>{detail.legacy.renewing ? 'Next renewal' : 'Access until'}</dt>
                <dd className='text-right font-medium'>{fmtDate(detail.legacy.next_period_start_date)}</dd>
                <dt className='text-muted-foreground'>Renewals</dt>
                <dd className='text-right font-medium'>{detail.legacy.renewals ?? 0}</dd>
              </dl>
            ) : (
              <p className='text-muted-foreground text-sm'>No legacy subscription on record.</p>
            )}
          </CardContent>
        </Card>

        {/* Activity */}
        <Card>
          <CardHeader>
            <CardTitle>Activity</CardTitle>
          </CardHeader>
          <CardContent className='grid grid-cols-2 gap-4'>
            {[
              { label: 'Fixtures submissions', value: detail.activity.fixturesSubmissions },
              { label: 'Prize-draw wins', value: detail.activity.drawWins },
              { label: 'Followers', value: detail.activity.followers },
              { label: 'Following', value: detail.activity.following },
            ].map((s) => (
              <div key={s.label} className='bg-muted/40 rounded-lg border p-4'>
                <p className='text-2xl font-semibold'>{s.value}</p>
                <p className='text-muted-foreground text-xs'>{s.label}</p>
              </div>
            ))}
            <div className='col-span-2 text-muted-foreground text-xs'>
              Joined {fmtDate(p.created_at)} · Updated {fmtDate(p.updated_at)}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
