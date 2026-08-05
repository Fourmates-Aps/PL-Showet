import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface StatCardProps {
  title: string;
  value?: string | number;
  subtitle?: string;
  icon?: React.ReactNode;
  accent?: boolean;
  /** When provided, renders a labelled breakdown instead of a single big value. */
  rows?: { label: string; value: string | number }[];
}

export function StatCard({ title, value, subtitle, icon, accent, rows }: StatCardProps) {
  return (
    <Card className={cn('@container/card', accent && 'border-primary/40')}>
      <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
        <CardTitle className='text-muted-foreground text-sm font-medium'>{title}</CardTitle>
        {icon ? <span className='text-muted-foreground'>{icon}</span> : null}
      </CardHeader>
      <CardContent>
        {rows ? (
          <div className='flex flex-col gap-2'>
            {rows.map((r) => (
              <div key={r.label} className='flex items-baseline justify-between gap-2'>
                <span className='text-muted-foreground text-xs'>{r.label}</span>
                <span className='text-xl font-bold tabular-nums'>{r.value}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className='text-3xl font-bold tabular-nums'>{value}</div>
        )}
        {subtitle ? <p className='text-muted-foreground mt-1 text-xs'>{subtitle}</p> : null}
      </CardContent>
    </Card>
  );
}
