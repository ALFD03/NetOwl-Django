/**
 * El detalle de un mes en tablas: cada valor de cada eje con todas sus columnas,
 * la incidencia de cada zona y el desglose de un valor.
 *
 * Es lo que Analytics enseña en gráficos, para quien necesita leerlo fila a fila
 * o exportarlo. Lee el cierre del mes —sin barra de días— con los mismos hooks
 * que Analytics, así que las dos páginas no pueden dar cifras distintas.
 */

import { useState } from 'react';
import { Layers } from 'lucide-react';

import { ActionBar, EmptyState } from '@/shared/ui';
import { useSupportAnalytics } from '../hooks/useSupportAnalytics';
import type { SupportAnalyticsProps, SupportDimension } from '../types';
import { SupportBreakdownFilters } from './analytics/SupportAnalyticsFilters';
import { SupportBreakdownModal } from './analytics/SupportBreakdownModal';
import { SupportDimensionPanel } from './analytics/SupportDimensionPanel';
import { SupportIncidenceTable } from './analytics/SupportIncidenceTable';

interface Props {
  analyticsData?: SupportAnalyticsProps['analyticsData'];
  period: string;
}

export function SupportMonthDetail({ analyticsData, period }: Props) {
  const [selectedGroup, setSelectedGroup] = useState('');
  const [dimension, setDimension] = useState<SupportDimension>('zona');

  const data = useSupportAnalytics({ analyticsData, selectedPeriod: period }, selectedGroup, dimension);
  const { activeGroupName, hasGroups, dimensionRows, zones, breakdown, openBreakdown, closeBreakdown } = data;

  return (
    <div className="space-y-6">
      <ActionBar>
        <SupportBreakdownFilters
          groups={data.groupOptions}
          selectedGroup={activeGroupName}
          onGroupChange={setSelectedGroup}
          selectedDimension={dimension}
          onDimensionChange={setDimension}
        />
      </ActionBar>

      {!hasGroups ? (
        <EmptyState
          title="No hay datos de análisis disponibles para el periodo."
          description="Ejecuta el análisis del mes desde Importaciones para poblar las dimensiones de soporte."
          icon={<Layers />}
          bordered
        />
      ) : (
        <>
          {/* `key` remonta el panel al cambiar de eje, que es lo que descarta su
              estado local —la vista por departamento y el departamento filtrado—. */}
          <SupportDimensionPanel
            key={dimension}
            dimension={dimension}
            rows={dimensionRows}
            groupName={activeGroupName}
            period={period}
            onSelect={openBreakdown}
          />

          <SupportIncidenceTable rows={zones} groupName={activeGroupName} />

          <SupportBreakdownModal
            dimension={dimension}
            breakdown={breakdown}
            groupName={activeGroupName}
            period={period}
            onClose={closeBreakdown}
          />
        </>
      )}
    </div>
  );
}
