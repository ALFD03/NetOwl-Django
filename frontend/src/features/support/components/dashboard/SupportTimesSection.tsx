import { ArrowRightLeft, Clock, Hourglass, Timer } from 'lucide-react';
import { EquidistantTimeline, MetricCard } from '@/shared/ui';
import { formatInteger } from '@/shared/utils';

import type { useSupportDashboard } from '../../hooks/useSupportDashboard';
import {
  ASSIGNMENT,
  CLOSE_TOTAL,
  ESCALATION,
  TIME_MEASURE_META,
  distribution,
} from '../../lib/supportMetrics';
import { MEASURE_ICONS } from '../../lib/measureIcons';
import { SUPPORT_TIME_MEASURES } from '../../types';
import { Section } from '../Section';

type Dashboard = ReturnType<typeof useSupportDashboard>;

export function SupportTimesSection({
  stats,
  periodsLabel,
}: {
  stats: Dashboard['stats'];
  periodsLabel: string;
}) {
  const closeTotal = distribution(stats, CLOSE_TOTAL);
  const assignment = distribution(stats, ASSIGNMENT);
  const escalation = distribution(stats, ESCALATION);
  return (
    <Section
      id="tiempos"
      title="Tiempos"
      description="El promedio de cada medida de tiempo y la distribución del cierre total, de la asignación y de lo que ATC tarda en escalar."
      scope={periodsLabel}
      icon={<Timer />}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-8">
        {SUPPORT_TIME_MEASURES.map((measure) => {
          const goal = TIME_MEASURE_META[measure];

          return (
            <MetricCard
              key={measure}
              label={goal.label}
              value={`${stats[`time_mean_${measure}_hours`]} h`}
              color={goal.color}
              subValue={`${goal.caption} · ${formatInteger(stats[`sample_${measure}`])} medidos`}
              icon={MEASURE_ICONS[goal.color]}
            />
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <EquidistantTimeline
          title="Distribución Cierre Total"
          subtitle={`Creación → cierre · ${formatInteger(closeTotal.sample)} tickets medidos`}
          icon={<Clock className="h-5 w-5" />}
          theme="blue"
          min={closeTotal.min}
          p25={closeTotal.p25}
          median={closeTotal.median}
          average={closeTotal.average}
          p75={closeTotal.p75}
          max={closeTotal.max}
          std={closeTotal.std}
          pctAboveAvg={closeTotal.pctAboveAvg}
        />

        <EquidistantTimeline
          title="Distribución Asignación"
          subtitle={`Creación → asignación · ${formatInteger(assignment.sample)} tickets medidos`}
          icon={<Hourglass className="h-5 w-5" />}
          theme="slate"
          min={assignment.min}
          p25={assignment.p25}
          median={assignment.median}
          average={assignment.average}
          p75={assignment.p75}
          max={assignment.max}
          std={assignment.std}
          pctAboveAvg={assignment.pctAboveAvg}
        />

        {escalation.sample > 0 && (
          <div className="xl:col-span-2">
            <EquidistantTimeline
              title="Distribución Hasta Escalar"
              subtitle={`Creación → paso a Soporte · ${formatInteger(escalation.sample)} escalados medidos`}
              icon={<ArrowRightLeft className="h-5 w-5" />}
              theme="yellow"
              min={escalation.min}
              p25={escalation.p25}
              median={escalation.median}
              average={escalation.average}
              p75={escalation.p75}
              max={escalation.max}
              std={escalation.std}
              pctAboveAvg={escalation.pctAboveAvg}
            />
          </div>
        )}
      </div>
    </Section>
  );
}
