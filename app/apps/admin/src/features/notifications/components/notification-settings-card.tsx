'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent
} from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';

export type NotificationSetting = {
  category: string;
  enabled: boolean;
  updated_at: string | null;
};

type Props = {
  settings: NotificationSetting[];
  action: (category: string, enabled: boolean) => Promise<void>;
};

// Danish labels + help for the 4 broadcast categories.
const LABELS: Record<string, { title: string; help: string }> = {
  fixtures: {
    title: 'Fixtures',
    help: 'Ny runde, deadline og kamp-start påmindelser'
  },
  player_vote: {
    title: 'Ugens spiller',
    help: 'Afstemning åbner og lukker'
  },
  prize_draw: {
    title: 'Lodtrækning',
    help: 'Lodtrækning snart og vinder-besked'
  },
  quiz: { title: 'Quiz', help: 'Ny quiz er live' }
};

const ORDER = ['player_vote', 'prize_draw', 'quiz', 'fixtures'];

function fmt(ts: string | null): string {
  if (!ts) return '';
  try {
    return new Date(ts).toLocaleString('da-DK', {
      dateStyle: 'short',
      timeStyle: 'short'
    });
  } catch {
    return '';
  }
}

export function NotificationSettingsCard({ settings, action }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  // Optimistic local state keyed by category.
  const [local, setLocal] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(settings.map((s) => [s.category, s.enabled]))
  );
  const [busy, setBusy] = useState<string | null>(null);

  const byCategory = Object.fromEntries(settings.map((s) => [s.category, s]));
  const rows = ORDER.filter((c) => byCategory[c]);

  function toggle(category: string, next: boolean) {
    setLocal((prev) => ({ ...prev, [category]: next }));
    setBusy(category);
    startTransition(async () => {
      try {
        await action(category, next);
        router.refresh();
      } catch {
        // revert on failure
        setLocal((prev) => ({ ...prev, [category]: !next }));
      } finally {
        setBusy(null);
      }
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Automatiske notifikationer</CardTitle>
        <CardDescription>
          Slå automatiske push-beskeder fra pr. kategori. Når en kategori er slået
          fra, sendes ingen beskeder i den kategori, før den slås til igen.
        </CardDescription>
      </CardHeader>
      <CardContent className='divide-y'>
        {rows.map((category) => {
          const meta = LABELS[category] ?? { title: category, help: '' };
          const setting = byCategory[category];
          const on = local[category];
          return (
            <div
              key={category}
              className='flex items-center justify-between gap-4 py-3'
            >
              <div className='min-w-0'>
                <div className='text-sm font-medium'>{meta.title}</div>
                <div className='text-muted-foreground text-xs'>{meta.help}</div>
                {setting.updated_at && (
                  <div className='text-muted-foreground mt-0.5 text-[11px]'>
                    Ændret: {fmt(setting.updated_at)}
                  </div>
                )}
              </div>
              <Switch
                checked={on}
                disabled={pending && busy === category}
                onCheckedChange={(next) => toggle(category, next)}
                aria-label={`${meta.title} notifikationer`}
              />
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
