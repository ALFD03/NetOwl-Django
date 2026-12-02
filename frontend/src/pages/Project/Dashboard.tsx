import { ProjectReportView } from '@/features/project';
import type { ProjectReportProps } from '@/features/project/types';
import { AppLayout } from '@/shared/layout/AppLayout';

export default function ProjectDashboard(props: ProjectReportProps) {
  return (
    <AppLayout>
      <ProjectReportView {...props} />
    </AppLayout>
  );
}
