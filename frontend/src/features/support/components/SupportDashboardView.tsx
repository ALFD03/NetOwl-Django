/**
 * Portada de soporte: el promedio de los meses evaluados del año elegido.
 *
 * Va por secciones con un índice arriba: volumen y cierre, tiempos, los tickets
 * abiertos ahora y las tendencias por grupo. Los abiertos tienen su propio
 * permiso y, sin él, no aparecen.
 *
 * El total de la empresa es la suma de los grupos: lo que ATC escala cuenta una
 * vez como cierre de ATC y otra como ticket de Soporte (ver
 * `services/support/analytics/escalamiento.py`).
 */

import { Activity, FolderOpen, Layers, Timer } from 'lucide-react';

import { PERMISSIONS } from '@/shared/constants/permissions';
import { usePermissions } from '@/shared/hooks/usePermissions';
import { ActionBar, YearSelector } from '@/shared/ui';

import type { useSupportDashboard } from '../hooks/useSupportDashboard';
import type { SupportDashboardProps } from '../types';
import { SupportTimesSection } from './dashboard/SupportTimesSection';
import { SupportTrendsSection } from './dashboard/SupportTrendsSection';
import { SupportVolumeSection } from './dashboard/SupportVolumeSection';
import { OpenTicketsPanel } from './flow/OpenTicketsPanel';
import { Section, SectionsNav, type SectionDef } from './Section';
import { SupportHistoryModal } from './SupportHistoryModal';

interface SupportDashboardViewProps {
  data: ReturnType<typeof useSupportDashboard>;
  open?: SupportDashboardProps['open'];
}

export function SupportDashboardView({ data, open = null }: SupportDashboardViewProps) {
  const { can } = usePermissions();
  const showOpen = can(PERMISSIONS.VIEW_SUPPORT_OPEN);

  const {
    years,
    year,
    changeYear,
    evaluatedPeriods,
    stats,
    trendCards,
    groupCards,
    setSelectedTrend,
  } = data;

  const periodsLabel = `${evaluatedPeriods} ${evaluatedPeriods === 1 ? 'mes evaluado' : 'meses evaluados'} de ${year}`;

  const sections: SectionDef[] = [
    { id: 'volumen', title: 'Volumen y cierre', icon: <Layers /> },
    { id: 'tiempos', title: 'Tiempos', icon: <Timer /> },
    ...(showOpen ? [{ id: 'abiertos', title: 'Abiertos ahora', icon: <FolderOpen /> }] : []),
    { id: 'tendencias', title: 'Tendencias y grupos', icon: <Activity /> },
  ];

  return (
    <div className="space-y-10">
      <ActionBar className="mb-0">
        <YearSelector value={year} options={years} onChange={changeYear} />
      </ActionBar>
      <SectionsNav sections={sections} />

      <SupportVolumeSection stats={stats} periodsLabel={periodsLabel} />

      <SupportTimesSection stats={stats} periodsLabel={periodsLabel} />

      {showOpen && (
        <Section
          id="abiertos"
          title="Tickets abiertos ahora"
          description="Cuánto llevan abiertos desde su creación y cuánto en la etapa en que están, con el reloj en la hora de Caracas y los logs del último análisis."
          scope="Hoy"
          icon={<FolderOpen />}
        >
          <OpenTicketsPanel open={open} />
        </Section>
      )}

      <SupportTrendsSection
        trendCards={trendCards}
        groupCards={groupCards}
        setSelectedTrend={setSelectedTrend}
        periodsLabel={periodsLabel}
      />

      <SupportHistoryModal data={data} />
    </div>
  );
}
