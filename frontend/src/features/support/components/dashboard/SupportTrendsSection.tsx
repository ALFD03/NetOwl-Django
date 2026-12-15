import { Fragment } from 'react';
import { Activity, Clock, Users } from 'lucide-react';
import { EmptyState, MetricCard, NeonContainer, ProgressBar } from '@/shared/ui';
import { SparklineCard } from '@/shared/ui/metrics/charts';
import { formatInteger, formatOneDecimal } from '@/shared/utils';

import type { useSupportDashboard } from '../../hooks/useSupportDashboard';
import { Section } from '../Section';

type Dashboard = ReturnType<typeof useSupportDashboard>;

function mttrGapLabel(deltaHours: number): string {
  if (deltaHours === 0) return 'En línea con el promedio global';
  const faster = deltaHours < 0;
  return `${Math.abs(deltaHours)} h ${faster ? 'más rápido' : 'más lento'} que el promedio global`;
}

export function SupportTrendsSection({
  trendCards,
  groupCards,
  setSelectedTrend,
  periodsLabel,
}: {
  trendCards: Dashboard['trendCards'];
  groupCards: Dashboard['groupCards'];
  setSelectedTrend: Dashboard['setSelectedTrend'];
  periodsLabel: string;
}) {
  return (
    <Section
      id="tendencias"
      title="Tendencias y grupos de trabajo"
      description="Cada tasa y cada tiempo mes a mes —pulsa una tarjeta para ver el histórico completo— y el rendimiento de cada grupo."
      scope={periodsLabel}
      icon={<Activity />}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <NeonContainer
          theme="blue"
          title="Matriz de Tendencias por Periodo"
          subtitle="Click en cualquier tarjeta para ver el histórico completo"
          icon={<Activity className="h-5 w-5" />}
        >
          <div className="grid h-full flex-1 grid-cols-1 items-center gap-3.5 sm:grid-cols-2">
            {trendCards.map((card) => (
              <SparklineCard
                key={card.id}
                title={card.title}
                value={card.value}
                color={card.color}
                labels={card.labels}
                values={card.values}
                onClick={() => setSelectedTrend(card)}
              />
            ))}
          </div>
        </NeonContainer>

        <NeonContainer
          theme="green"
          title="Rendimiento por Grupo de Trabajo"
          subtitle="Promedio de todos los periodos, ordenado por volumen"
          icon={<Users className="h-5 w-5" />}
        >
          {groupCards.length === 0 ? (
            <EmptyState title="Sin métricas por grupo de trabajo." icon={<Users />} />
          ) : (
            <div className="grid h-full flex-1 grid-cols-1 items-stretch gap-3.5 sm:grid-cols-2">
              {groupCards.map((card) => (
                <Fragment key={card.id}>
                  <MetricCard
                    label={card.label}
                    value={`${card.pctResolved}%`}
                    caption={`${formatInteger(card.totalTickets)} tickets/mes · ${card.sharePct}% del total`}
                    color={card.color}
                    indicator
                  >
                    <ProgressBar
                      label="Resueltos"
                      percent={card.pctResolved}
                      valueLabel={`${card.pctResolved}%`}
                      color="green"
                    />
                    <ProgressBar
                      label="Cancelados"
                      percent={card.pctCancelled}
                      valueLabel={`${card.pctCancelled}%`}
                      color="red"
                    />
                    {card.pctEscalated > 0 && (
                      <ProgressBar
                        label="Escalados a Soporte"
                        percent={card.pctEscalated}
                        valueLabel={`${card.pctEscalated}%`}
                        color="yellow"
                      />
                    )}
                    <ProgressBar
                      label="Rezagados"
                      percent={card.pctLagging}
                      valueLabel={`${card.pctLagging}%`}
                      color="yellow"
                    />
                  </MetricCard>

                  <MetricCard
                    label={`${card.label} · Cierre Total`}
                    value={`${card.mttr} h`}
                    caption={`Mediana ${card.mttrMedian} h · asignación ${formatOneDecimal(card.wait)} h`}
                    subValue={mttrGapLabel(card.mttrDelta)}
                    color={card.mttrColor}
                    icon={<Clock className="h-4 w-4 text-sky-400" />}
                  >
                    <ProgressBar
                      label="Excede el promedio"
                      percent={card.pctAboveAvg}
                      valueLabel={`${card.pctAboveAvg}%`}
                      color="blue"
                    />
                  </MetricCard>
                </Fragment>
              ))}
            </div>
          )}
        </NeonContainer>
      </div>
    </Section>
  );
}
