import { useState } from 'react';

import { ACTIVITIES } from '../options';
import type { Outcomes, ProjectKind } from '../types';

export function useProjectActivity(activities: Partial<Record<ProjectKind, { summary: Outcomes }>>) {
  const [activity, setActivity] = useState<ProjectKind>(() =>
    !activities.installations?.summary.total && activities.assistance?.summary.total
      ? 'assistance'
      : 'installations',
  );
  const doneLabel = ACTIVITIES.find(({ value }) => value === activity)!.doneLabel;
  return { activity, setActivity, doneLabel };
}
