/** Gráficas de dona de la página de cambios de plan. */

import { useMemo, useState } from 'react';
import type { ActiveElement, ChartData, ChartEvent } from 'chart.js';
import { ArrowUpDown, PieChart } from 'lucide-react';

import { DoughnutChart, getDoughnutOptions } from '@/shared/charts';
import { CHART_PALETTE, METRIC_COLOR, SURFACE } from '@/shared/constants/theme';
import { EmptyState, NeonContainer } from '@/shared/ui';
import { formatInteger, formatPeriodLabel } from '@/shared/utils';
import type { PlanChangesResponse } from '../../types';

interface Slice {
  label: string;
  value: number;
  color: string;
}

interface CountDoughnutProps {
  slices: Slice[];
  centerTitle: string;
  emptyTitle: string;
  emptyDescription: string;
}

function CountDoughnut({ slices, centerTitle, emptyTitle, emptyDescription }: CountDoughnutProps) {
  const [active, setActive] = useState<number | null>(null);
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  const activeSlice = active === null ? null : slices[active];

  const data = useMemo<ChartData<'doughnut'>>(
    () => ({
      labels: slices.map((slice) => slice.label),
      datasets: [
        {
          label: centerTitle,
          data: slices.map((slice) => slice.value),
          backgroundColor: slices.map((slice) => slice.color),
          borderWidth: 2,
          borderColor: SURFACE.secondary,
        },
      ],
    }),
    [slices, centerTitle],
  );

  const options = useMemo(
    () =>
      getDoughnutOptions(
        {
          title: activeSlice ? activeSlice.label : centerTitle,
          value: formatInteger(activeSlice ? activeSlice.value : total),
          color: activeSlice?.color,
        },
        (_event: ChartEvent, elements: ActiveElement[]) => {
          const next = elements.length ? elements[0].index : null;
          setActive((previous) => (previous === next ? previous : next));
        },
        { valueSuffix: '', minLabelValue: 1 },
      ),
    [activeSlice, centerTitle, total],
  );

  if (total === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        icon={<PieChart />}
      />
    );
  }

  return <DoughnutChart data={data} options={options} className="h-80 w-full" />;
}

interface Props {
  selectedMonth: string;
  summary: PlanChangesResponse['summary'];
  evpetSummary: PlanChangesResponse['evpetSummary'];
}

export function PlanChangesCharts({ selectedMonth, summary, evpetSummary }: Props) {
  const evpetSlices = useMemo<Slice[]>(
    () =>
      evpetSummary.byState.map((row, index) => ({
        label: row.state,
        value: row.count,
        color: row.state.toLowerCase().includes('activ')
          ? METRIC_COLOR.green
          : CHART_PALETTE[(index + 1) % CHART_PALETTE.length],
      })),
    [evpetSummary.byState],
  );

  const changeSlices = useMemo<Slice[]>(
    () => [
      { label: 'Upgrades', value: summary.upgrades, color: METRIC_COLOR.green },
      { label: 'Downgrades', value: summary.downgrades, color: METRIC_COLOR.red },
    ],
    [summary.upgrades, summary.downgrades],
  );

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <NeonContainer
        theme="blue"
        title="Clientes EVPET por estado"
        subtitle={`${formatInteger(evpetSummary.totalEvpet)} de ${formatInteger(evpetSummary.totalSubscriptions)} suscripciones`}
        icon={<PieChart className="h-5 w-5" />}
      >
        <CountDoughnut
          slices={evpetSlices}
          centerTitle="Clientes EVPET"
          emptyTitle="Sin clientes EVPET"
          emptyDescription="Importa las suscripciones con los campos de Cliente EVPET y Estado EVPET."
        />
      </NeonContainer>

      <NeonContainer
        theme="purple"
        title="Upgrades vs Downgrades"
        subtitle={`Mes evaluado: ${formatPeriodLabel(selectedMonth)}`}
        icon={<ArrowUpDown className="h-5 w-5" />}
      >
        <CountDoughnut
          slices={changeSlices}
          centerTitle="Cambios de plan"
          emptyTitle="Sin movimientos de cambio de plan"
          emptyDescription="Importa los logs con la columna de diferencia para ver la distribución."
        />
      </NeonContainer>
    </div>
  );
}
