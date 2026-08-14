import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { BenefitsEditor } from '@/features/membership/components/benefits-editor';

export const metadata = {
  title: 'Dashboard: Membership benefits'
};

export default function MembershipBenefitsPage() {
  return (
    <PageContainer scrollable>
      <div className='flex w-full flex-col space-y-4'>
        <Heading
          title='Membership benefits'
          description='Edit the “Bliv medlem og få eksklusive fordele” cards shown on the front page, Bliv medlem and Om PL Showet'
        />
        <Separator />
        <BenefitsEditor />
      </div>
    </PageContainer>
  );
}
