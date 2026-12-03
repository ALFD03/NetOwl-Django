import type { SelectOption } from '@/shared/ui/inputs/SelectMenu';

export type ProjectKind = 'installations' | 'assistance';

export interface DurationStats {
  mean: number;
  median: number;
  p25: number;
  p75: number;
  min: number;
  max: number;
  std: number;
  above_mean_rate: number;
  sample: number;
}

export interface Outcomes {
  total: number;
  done: number;
  cancelled: number;
  pending: number;
  done_rate: number;
  cancelled_rate: number;
  pending_rate: number;
}

export interface ProjectZone {
  label: string | null;
  total: number;
  done: number;
  done_rate: number;
}

export interface StageDuration {
  id: number;
  label: string;
  stats: DurationStats | null;
}

type ActivityMap<T> = Partial<Record<ProjectKind, T>>;

export interface ProjectHistory {
  summary: Outcomes;
  latest: Outcomes;
  composition: { outcome: 'done' | 'cancelled'; new: boolean; count: number; rate: number }[];
  completion: DurationStats | null;
  stages: StageDuration[];
  zones: ProjectZone[];
  incomplete_durations: boolean;
}

export interface ProjectDashboardProps {
  period: string | null;
  periods: string[];
  months: { period: string; activities: ActivityMap<Outcomes> }[];
  activities: ActivityMap<ProjectHistory>;
}

export interface StageDraft {
  project: string;
  external_id: number;
  name: string;
  role: string;
}

export interface TagEntry {
  name: string;
  role: string;
}

export interface DetectedProjectTag {
  name: string;
  role: string | null;
  detected_label: string;
  review: boolean;
}

export interface ProjectStageOptions {
  projects: SelectOption[];
  stage_roles: SelectOption[];
}

export interface ProjectCatalogProps extends ProjectStageOptions {
  stages: StageDraft[];
  tag_roles: SelectOption[];
  tags: TagEntry[];
}

export interface ProjectStageNotificationsProps extends ProjectStageOptions {
  detected_stages: StageDraft[];
  ignored_stages: StageDraft[];
}

export interface ProjectTagNotificationsProps {
  tag_roles: SelectOption[];
  tags: TagEntry[];
  detected_tags: DetectedProjectTag[];
}

export type ProjectDimension = 'site' | 'zone' | 'branch' | 'crew';
export type ProjectDuration =
  'completion_hours' | 'assignment_hours' | 'waiting_hours' | 'work_hours' | 'manager_hours';

export interface ProjectCut extends Outcomes {
  composition: ProjectHistory['composition'];
  durations: Record<ProjectDuration, DurationStats>;
  stages: StageDuration[];
}

export interface ProjectGroup extends ProjectCut {
  label: string | null;
}

export interface CancellationReasons {
  items: { label: string; count: number }[];
  unclassified: number;
}

export interface ProjectManager extends Outcomes {
  label: string;
  hours_total: number;
  hours: DurationStats;
}

export interface ProjectMonthlyReport {
  summary: ProjectCut;
  dimensions: Record<ProjectDimension, ProjectGroup[]>;
  cancellation_reasons: {
    global: CancellationReasons;
    crews: (CancellationReasons & { label: string | null })[];
  };
  managers: ProjectManager[];
}

export interface ProjectAnalyticsProps {
  period: string | null;
  periods: string[];
  activities: ActivityMap<ProjectMonthlyReport>;
}

export type ProjectResultSummary = Pick<ProjectCut, keyof Outcomes | 'durations'>;

export interface ProjectResultsProps extends ProjectAnalyticsProps {
  history: { period: string; activities: ActivityMap<ProjectResultSummary> }[];
}
