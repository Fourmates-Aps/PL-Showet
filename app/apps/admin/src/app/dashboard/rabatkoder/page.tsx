import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { RabatkoderEditor } from '@/features/rabatkoder/components/rabatkoder-editor';

export const metadata = {
  title: 'Dashboard: Rabatkoder'
};

export default function RabatkoderPage() {
  return (
    <PageContainer scrollable>
      <div className='flex w-full flex-col space-y-4'>
        <Heading
          title='Rabatkoder'
          description='Add, edit and remove the partner discount codes members see in the app'
        />
        <Separator />
        <RabatkoderEditor />
      </div>
    </PageContainer>
  );
}
