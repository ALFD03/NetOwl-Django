import { Layers } from 'lucide-react';

import { CompositionBreakdown, NeonContainer } from '@/shared/ui';
import { formatInteger } from '@/shared/utils';

import type { ProjectHistory } from '../types';
import { percent } from './ProjectAnalyticsCharts';

export function ProjectClosureComposition({
  composition,
  doneLabel,
  subtitle,
}: {
  composition: ProjectHistory['composition'];
  doneLabel: string;
  subtitle: string;
}) {
  return (
    <NeonContainer
      title="Composición de cierres"
      subtitle={subtitle}
      icon={<Layers className="h-5 w-5" />}
      theme="purple"
    >
      <CompositionBreakdown
        items={composition.map(({ outcome, new: current, count, rate }) => ({
          label: `${outcome === 'done' ? doneLabel : 'Canceladas'} ${current ? 'del mes' : 'de arrastre'}`,
          rate,
          valueLabel: percent(rate),
          caption: `${formatInteger(count)} ${count === 1 ? 'tarea' : 'tareas'}`,
          tone: outcome === 'done' ? (current ? 'green' : 'purple') : current ? 'red' : 'yellow',
        }))}
      />
    </NeonContainer>
  );
}
