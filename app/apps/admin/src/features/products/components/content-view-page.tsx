import { getContentById } from '@/lib/content';
import { notFound } from 'next/navigation';
import ContentForm from './content-form';

type ContentViewPageProps = {
  contentId: string;
};

export default async function ContentViewPage({
  contentId
}: ContentViewPageProps) {
  let content = null;
  let pageTitle = 'Create New Content';

  if (contentId !== 'new') {
    try {
      content = await getContentById(Number(contentId));
      if (!content) {
        notFound();
      }
      pageTitle = `Edit Content`;
    } catch (error) {
      console.error('Error fetching content:', error);
      notFound();
    }
  }

  return <ContentForm initialData={content} pageTitle={pageTitle} />;
}
