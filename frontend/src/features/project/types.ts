import type { SelectOption } from '@/shared/ui/inputs/SelectMenu';

export type ProjectKind = 'installations' | 'assistance';
export type Dimension = 'zone' | 'branch' | 'crew' | 'site';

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

export interface Summary extends Outcomes {
  composition: { outcome: 'done' | 'cancelled'; new: boolean; count: number; rate: number }[];
  durations: Record<
    'completion_hours' | 'assignment_hours' | 'waiting_hours' | 'work_hours' | 'manager_hours',
    DurationStats
  >;
  stages: { id: number; label: string; terminal: boolean; stats: DurationStats }[];
}

export interface ReasonCounts {
  items: { label: string; count: number }[];
  unclassified: number;
}

export interface ManagerResult extends Outcomes {
  label: string;
  hours_total: number;
  hours: DurationStats;
}

export interface ActivityReport {
  summary: Summary;
  dimensions: Record<Dimension, (Summary & { label: string | null })[]>;
  cancellation_reasons: {
    global: ReasonCounts;
    crews: (ReasonCounts & { label: string | null })[];
  };
  managers: ManagerResult[];
}

export interface ProjectReportProps {
  period: string | null;
  periods: string[];
  activities: Partial<Record<ProjectKind, ActivityReport>>;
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
