import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { isAdmin } from '@/lib/adminAuth';
import { QuizEditor } from '@/features/quizzes/components/quiz-editor';

export const metadata = { title: 'Dashboard: Ny quiz' };

export default async function NewQuizPage() {
  if (!(await isAdmin())) redirect('/dashboard/overview');
  return (
    <PageContainer scrollable>
      <div className='flex w-full flex-col space-y-4'>
        <Heading title='Ny quiz' description='Tilføj spørgsmål og svar, og udgiv når den er klar' />
        <Separator />
        <QuizEditor initial={null} />
      </div>
    </PageContainer>
  );
}
