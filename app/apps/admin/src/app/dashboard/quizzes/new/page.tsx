import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { isAdmin } from '@/lib/adminAuth';
import { QuizEditor } from '@/features/quizzes/components/quiz-editor';

export const metadata = { title: 'Dashboard: New quiz' };

export default async function NewQuizPage() {
  if (!(await isAdmin())) redirect('/dashboard/overview');
  return (
    <PageContainer scrollable>
      <div className='flex w-full flex-col space-y-4'>
        <Heading title='New quiz' description='Add questions, answers and a per-question timer, then publish when ready.' />
        <Separator />
        <QuizEditor initial={null} />
      </div>
    </PageContainer>
  );
}
