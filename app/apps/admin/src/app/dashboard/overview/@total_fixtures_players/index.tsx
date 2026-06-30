'use client';

import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { supabase } from '@/utils/supabase';
import { useQuery } from '@tanstack/react-query';

function useTotalFixturesPlayers() {
  return useQuery({
    queryKey: ['total-unique-players'],
    queryFn: async () => {
      const { data } = await supabase.rpc('count_total_unique_players');

      return data ?? 0;
    }
  });
}

export default function TotalFixturesPlayers() {
  const { data: totalFixturesPlayers } = useTotalFixturesPlayers();

  return (
    <Card className='@container/card'>
      <CardHeader>
        <CardDescription>Number of All Time Fixtuers Players</CardDescription>
        <CardTitle className='text-2xl font-semibold tabular-nums @[250px]/card:text-3xl'>
          {totalFixturesPlayers}
        </CardTitle>
        {/* <CardAction>
          <Badge variant='outline'>
            <IconTrendingUp />
            +12.5%
          </Badge>
        </CardAction> */}
      </CardHeader>
      {/* <CardFooter className='flex-col items-start gap-1.5 text-sm'>
        <div className='line-clamp-1 flex gap-2 font-medium'>
          Trending up this month <IconTrendingUp className='size-4' />
        </div>
        <div className='text-muted-foreground'>
          Visitors for the last 6 months
        </div>
      </CardFooter> */}
    </Card>
  );
}