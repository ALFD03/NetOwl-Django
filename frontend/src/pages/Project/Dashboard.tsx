import { ProjectDashboardView } from '@/features/project';
import type { ProjectDashboardProps } from '@/features/project/types';
import { AppLayout } from '@/shared/layout/AppLayout';

export default function ProjectDashboard(props: ProjectDashboardProps) {
  return (
    <AppLayout>
      <ProjectDashboardView {...props} />
    </AppLayout>
  );
}
