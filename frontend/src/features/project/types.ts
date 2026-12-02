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

export interface StageEntry extends StageDraft {
  terminal: boolean;
}

export interface TagEntry {
  name: string;
  role: string;
}

export interface ProjectCatalogProps {
  projects: SelectOption[];
  stage_roles: SelectOption[];
  tag_roles: SelectOption[];
  stages: StageEntry[];
  tags: TagEntry[];
}
