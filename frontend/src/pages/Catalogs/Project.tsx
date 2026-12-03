import { ProjectCatalogView } from '@/features/project';
import type { ProjectCatalogProps } from '@/features/project/types';

export default function ProjectCatalog(props: ProjectCatalogProps) {
  return <ProjectCatalogView {...props} />;
}
