import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { WheelEditor } from '@/features/wheel/components/wheel-editor';
import { WheelWinners } from '@/features/wheel/components/wheel-winners';

export const metadata = {
  title: 'Dashboard: Prize wheel'
};

export default function WheelPage() {
  return (
    <PageContainer scrollable>
      <div className='flex w-full flex-col space-y-4'>
        <Heading
          title='Prize wheel'
          description='Manage the Lykkehjul segments and odds, and see who has won'
        />
        <Separator />
        <WheelEditor />
        <WheelWinners />
      </div>
    </PageContainer>
  );
}
