import { notFound, redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { isAdmin } from '@/lib/adminAuth';
import { getQuizForEdit } from '@/lib/quizzes';
import { QuizEditor } from '@/features/quizzes/components/quiz-editor';

export const metadata = { title: 'Dashboard: Quiz' };

export default async function EditQuizPage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) redirect('/dashboard/overview');
  const { id } = await params;
  const quiz = await getQuizForEdit(id);
  if (!quiz) notFound();

  return (
    <PageContainer scrollable>
      <div className='flex w-full flex-col space-y-4'>
        <Heading
          title={quiz.status === 'draft' ? 'Rediger quiz' : quiz.title}
          description={quiz.status === 'draft' ? 'Udkast — rediger og udgiv' : 'Udgivet quiz'}
        />
        <Separator />
        <QuizEditor initial={quiz} />
      </div>
    </PageContainer>
  );
}
