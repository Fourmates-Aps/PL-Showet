import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { isAdmin } from '@/lib/adminAuth';
import { listQuizzes } from '@/lib/quizzes';
import { QuizzesList } from '@/features/quizzes/components/quizzes-list';

export const metadata = { title: 'Dashboard: Quizzes' };

export default async function QuizzesPage() {
  if (!(await isAdmin())) redirect('/dashboard/overview');
  const quizzes = await listQuizzes();

  return (
    <PageContainer scrollable>
      <div className='flex w-full flex-col space-y-4'>
        <Heading title='Quizzes' description='Lav quizzer, luk ved deadline og bedøm — +2 point pr. rigtigt svar' />
        <Separator />
        <QuizzesList quizzes={quizzes} />
      </div>
    </PageContainer>
  );
}
