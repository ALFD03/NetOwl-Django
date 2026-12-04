/** Results de soporte: el historial de cierres y el detalle de un mes en tablas. */

import { Table2 } from 'lucide-react';

import { DataTable, NeonContainer, ResultPeriodModal, type Column } from '@/shared/ui';
import { formatInteger, formatOneDecimal, formatPeriodLabel, formatTwoDecimals } from '@/shared/utils';
import type { SupportHistoryRow, SupportResultsProps } from '../types';
import { useResultPeriod } from '@/shared/hooks/useResultPeriod';
import { SupportMonthDetail } from './SupportMonthDetail';

const dec = formatTwoDecimals;
const hrs = formatOneDecimal;

const COLUMNS: Column<SupportHistoryRow>[] = [
  { header: 'Periodo', accessor: (r) => <span className="font-bold text-white">{formatPeriodLabel(r.report_period)}</span>, sortKey: 'report_period' },
  { header: 'Creados', accessor: (r) => formatInteger(r.tickets_created), align: 'right', sortKey: 'tickets_created' },
  { header: 'Cerrados', accessor: (r) => <span className="text-sky-400">{formatInteger(r.tickets_closed)}</span>, align: 'right', sortKey: 'tickets_closed' },

  { header: '% Resueltos', accessor: (r) => <span className="font-semibold text-emerald-400">{dec(r.pct_resolved)}%</span>, align: 'right', sortKey: 'pct_resolved' },
  { header: '% Resueltos del Mes', accessor: (r) => <span className="text-emerald-400">{dec(r.pct_resolved_in_period)}%</span>, align: 'right', sortKey: 'pct_resolved_in_period' },
  { header: '% Resueltos Arrastre', accessor: (r) => <span className="text-purple-400">{dec(r.pct_resolved_carryover)}%</span>, align: 'right', sortKey: 'pct_resolved_carryover' },

  { header: '% Cancelados', accessor: (r) => <span className="font-semibold text-rose-400">{dec(r.pct_cancelled)}%</span>, align: 'right', sortKey: 'pct_cancelled' },
  { header: '% Cancelados del Mes', accessor: (r) => <span className="text-rose-400">{dec(r.pct_cancelled_in_period)}%</span>, align: 'right', sortKey: 'pct_cancelled_in_period' },
  { header: '% Cancelados Arrastre', accessor: (r) => <span className="text-purple-400">{dec(r.pct_cancelled_carryover)}%</span>, align: 'right', sortKey: 'pct_cancelled_carryover' },

  { header: 'Escalados', accessor: (r) => <span className="text-amber-300">{formatInteger(r.tickets_escalated)}</span>, align: 'right', sortKey: 'tickets_escalated' },
  { header: '% Escalados', accessor: (r) => <span className="font-semibold text-amber-300">{dec(r.pct_escalated)}%</span>, align: 'right', sortKey: 'pct_escalated' },

  { header: '% Rezagados', accessor: (r) => <span className="font-semibold text-amber-400">{dec(r.pct_lagging)}%</span>, align: 'right', sortKey: 'pct_lagging' },

  { header: 'Cierre Total (h)', accessor: (r) => hrs(r.time_mean_close_created_closed_hours), align: 'right', sortKey: 'time_mean_close_created_closed_hours' },
  { header: 'Cierre Total Mediana (h)', accessor: (r) => hrs(r.time_median_close_created_closed_hours), align: 'right', sortKey: 'time_median_close_created_closed_hours' },
  { header: 'Gestión (h)', accessor: (r) => hrs(r.time_mean_close_assigned_closed_hours), align: 'right', sortKey: 'time_mean_close_assigned_closed_hours' },
  { header: 'Asignación (h)', accessor: (r) => hrs(r.time_mean_assignment_hours), align: 'right', sortKey: 'time_mean_assignment_hours' },
  { header: 'Hasta Escalar (h)', accessor: (r) => hrs(r.time_mean_escalation_hours), align: 'right', sortKey: 'time_mean_escalation_hours' },
  { header: 'Hasta Escalar Mediana (h)', accessor: (r) => hrs(r.time_median_escalation_hours), align: 'right', sortKey: 'time_median_escalation_hours' },
];

export function SupportResultsView(props: SupportResultsProps) {
  const { history = [], selectedPeriod } = props;
  const detail = useResultPeriod('/api/support/results/', selectedPeriod || null, props);

  return (
    <>
      <NeonContainer
        theme="slate"
        title="Historial de cierres de Soporte Técnico"
        subtitle="Selecciona un período para consultar el detalle por grupo y dimensión."
        icon={<Table2 className="h-5 w-5" />}
        noPadding
      >
        <div className="h-[550px]">
          <DataTable
            columns={COLUMNS}
            data={history}
            rowKey={(row) => row.report_period}
            searchable
            searchPlaceholder="Buscar por período…"
            onRowClick={(row) => detail.select(row.report_period)}
          />
        </div>
      </NeonContainer>

      <ResultPeriodModal
        period={detail.period}
        subtitle="Resultados por grupo de trabajo, dimensión e incidencia por zona"
        onClose={() => detail.select(null)}
        loading={detail.loading}
        error={detail.error}
        retry={detail.retry}
      >
        {detail.period && detail.data?.selectedPeriod === detail.period ? (
          <SupportMonthDetail
            key={detail.period}
            analyticsData={detail.data.analyticsData}
            period={detail.period}
          />
        ) : null}
      </ResultPeriodModal>
    </>
  );
}
