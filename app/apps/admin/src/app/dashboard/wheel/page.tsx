import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { PrizesEditor } from '@/features/prizedraws/components/prizes-editor';
import { DrawWinners } from '@/features/prizedraws/components/draw-winners';

export const metadata = {
  title: 'Dashboard: Prize draw'
};

export default function PrizeDrawPage() {
  return (
    <PageContainer scrollable>
      <div className='flex w-full flex-col space-y-4'>
        <Heading
          title='Prize draw'
          description='Schedule the weekly prize; all members are auto-entered and the winner is drawn automatically'
        />
        <Separator />
        <PrizesEditor />
        <DrawWinners />
      </div>
    </PageContainer>
  );
}
