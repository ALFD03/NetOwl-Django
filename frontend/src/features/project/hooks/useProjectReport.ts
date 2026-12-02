import { useState } from 'react';

import type { Dimension, ProjectKind, ProjectReportProps } from '../types';

export function useProjectReport({ activities }: ProjectReportProps) {
  const [activity, setActivity] = useState<ProjectKind>('installations');
  const [dimension, setDimension] = useState<Dimension>('zone');
  const [group, setGroup] = useState('');
  const report = activities[activity];
  const rows = report?.dimensions[dimension] ?? [];
  const selected = rows.find((row) => JSON.stringify(row.label) === group);
  const selectDimension = (next: Dimension) => {
    setDimension(next);
    setGroup('');
  };

  return {
    activity,
    selectActivity: (next: ProjectKind) => {
      setActivity(next);
      setGroup('');
    },
    dimension,
    selectDimension,
    group: selected ? group : '',
    setGroup,
    rows,
    report,
    summary: selected ?? report?.summary,
  };
}
