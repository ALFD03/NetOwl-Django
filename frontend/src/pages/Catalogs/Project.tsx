import { ProjectCatalogView } from '@/features/project';
import type { ProjectCatalogProps } from '@/features/project/types';
import { AppLayout } from '@/shared/layout/AppLayout';

export default function ProjectCatalog(props: ProjectCatalogProps) {
  return (
    <AppLayout>
      <ProjectCatalogView {...props} />
    </AppLayout>
  );
}
