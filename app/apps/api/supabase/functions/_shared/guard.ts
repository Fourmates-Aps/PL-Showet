export function cronGuard(req: Request) {
  if (Deno.env.get("NODE_ENV") === "development") {
    return;
  }

  const configured = Deno.env.get('CRON_SECRET') ?? ''

  if (!configured) {
    // Fail closed: if not configured, don't allow traffic to avoid accidental exposure
    throw new Error('`CRON_SECRET` not configured');
  }

  const provided = req.headers.get('x-cron-secret') ?? req.headers.get('X-Cron-Secret')

  if (!provided || provided !== configured) {
    throw new Error('Forbidden');
  }
}

