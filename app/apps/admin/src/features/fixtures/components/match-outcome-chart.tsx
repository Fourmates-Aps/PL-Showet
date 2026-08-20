'use client';

import { useEffect, useState } from 'react';
import { PieChart, Pie, Cell } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { useClubColor } from '@/hooks/use-clubs';

type Props = {
  matchId: string;
  home: string;
  away: string;
};

type OutcomeDatum = { label: string; key: 'home_win' | 'draw' | 'away_win'; count: number };

const chartConfig = {
  count: {
    label: 'Submissions',
    color: 'var(--primary)'
  }
};

export default function MatchOutcomeChart({ matchId, home, away }: Props) {
  const [data, setData] = useState<OutcomeDatum[]>([]);
  const [loading, setLoading] = useState(true);

  const clubColor = useClubColor();
  const colors: Record<OutcomeDatum['key'], string> = {
    home_win: clubColor(home),
    draw: 'gray',
    away_win: clubColor(away)
  };

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch(
          `/api/fixtures/submissions/outcome?match_id=${encodeURIComponent(matchId)}`,
          { cache: 'no-store' }
        );
        const json = await res.json();
        if (!cancelled && json?.success) {
          setData(json.data || []);
        }
      } catch {
        // no-op
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [matchId]);

  if (loading) {
    return <div className="h-[250px] w-full rounded-lg border bg-muted/20" />;
  }

  const total = data.reduce((acc, d) => acc + d.count, 0);

  return (
    <ChartContainer config={chartConfig} className="aspect-auto h-[250px] w-full">
      <PieChart>
        <ChartTooltip
          cursor={{ fill: 'var(--primary)', opacity: 0.1 }}
          content={
            <ChartTooltipContent
              nameKey="count"
              labelFormatter={(_value, payload) => {
                const k =
                  (payload && payload[0] && (payload[0] as any)?.payload?.key) ||
                  undefined;
                if (k === 'home_win') return home;
                if (k === 'away_win') return away;
                return 'Draw';
              }}
              formatter={(value) => {
                const v = typeof value === 'number' ? value : Number(value);
                const pct = total > 0 ? (v / total) * 100 : 0;
                return <span>{pct.toFixed(0)}%</span>;
              }}
            />
          }
        />
        <Pie
          data={data}
          dataKey="count"
          nameKey="label"
          cx="50%"
          cy="50%"
          outerRadius={80}
          innerRadius={40}
          stroke="none"
        >
          {data.map((entry) => (
            <Cell key={entry.key} fill={colors[entry.key]} />
          ))}
        </Pie>
      </PieChart>
    </ChartContainer>
  );
}

