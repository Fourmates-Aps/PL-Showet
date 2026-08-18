import { auth, currentUser } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';

/**
 * Admin allowlist. Every admin route today gates on "is authenticated" only (no role
 * check) — user management is sensitive (edits profiles + membership), so it gets an
 * explicit allowlist on top. Set ADMIN_EMAILS to a comma-separated list of Clerk
 * account emails, e.g. ADMIN_EMAILS="a@x.dk,b@x.dk".
 */
export function getAdminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

/** True when the signed-in Clerk user's email is on the allowlist. */
export async function isAdmin(): Promise<boolean> {
  const { userId } = await auth();
  if (!userId) return false;
  const allow = getAdminEmails();
  if (allow.length === 0) return false; // fail closed: unconfigured = nobody
  const user = await currentUser();
  const emails = (user?.emailAddresses ?? []).map((e) => e.emailAddress.toLowerCase());
  return emails.some((e) => allow.includes(e));
}

/**
 * Route guard: returns a 401/403 NextResponse to short-circuit with, or null when the
 * caller is an allowlisted admin. Usage:
 *   const denied = await adminGuard();
 *   if (denied) return denied;
 */
export async function adminGuard(): Promise<NextResponse | null> {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!(await isAdmin())) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  return null;
}
