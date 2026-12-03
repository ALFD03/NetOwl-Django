import { ProjectResultsView } from '@/features/project/components/ProjectResultsView';
import type { ProjectResultsProps } from '@/features/project/types';

export default function ProjectResults(props: ProjectResultsProps) {
  return <ProjectResultsView {...props} />;
}
