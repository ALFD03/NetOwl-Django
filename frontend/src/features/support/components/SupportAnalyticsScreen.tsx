import { CalendarDays, Layers } from 'lucide-react';

import { AppLayout } from '@/shared/layout/AppLayout';
import { Section, SectionsNav } from './Section';
import { SupportAnalyticsFilters } from './analytics/SupportAnalyticsFilters';
import { SupportAnalyticsView } from './SupportAnalyticsView';
import { SUPPORT_DAY_CARDS, SUPPORT_DAY_CHARTS } from '../lib/supportDaySummary';
import { useSupportAnalyticsPage } from '../hooks/useSupportAnalyticsPage';
import type { SupportAnalyticsProps } from '../types';
import { DayProgressBar, DayBreakdownStatus } from '@/shared/ui';
import { DaySummary } from '@/shared/ui/metrics/charts';

export function SupportAnalyticsScreen(props: SupportAnalyticsProps) {
  const {
    periods,
    period,
    reload,
    data,
    setSelectedGroup,
    dimension,
    setDimension,
    availableDays,
    totalDays,
    selectedDay,
    selectDay,
    monthPeriod,
    series,
    groupSeries,
    previous,
    breakdown,
  } = useSupportAnalyticsPage(props);

  return (
    <AppLayout
      toolbar={
        <>
          <SupportAnalyticsFilters
            periods={periods}
            selectedPeriod={period}
            onPeriodChange={reload}
            groups={data.groupOptions}
            selectedGroup={data.activeGroupName}
            onGroupChange={setSelectedGroup}
            selectedDimension={dimension}
            onDimensionChange={setDimension}
          />
          {availableDays.length > 0 && (
            <div className="mb-8">
              <DayProgressBar
                availableDays={availableDays}
                monthPeriod={monthPeriod}
                daysInMonth={totalDays}
                selectedDay={selectedDay}
                onSelect={selectDay}
              />
            </div>
          )}
        </>
      }
    >
      <div className="space-y-10">
        <SectionsNav
          sections={[
            { id: 'dia', title: 'El día', icon: <CalendarDays /> },
            { id: 'grupo', title: 'El grupo', icon: <Layers /> },
          ]}
        />

        <Section
          id="dia"
          title="El día"
          description="Lo de ese día, lo que va del mes y cómo se compara con el día anterior. Muévete con la barra de días."
          scope={
            data.activeGroupName ? `${data.activeGroupName} · día ${selectedDay || '—'}` : undefined
          }
          icon={<CalendarDays />}
        >
          <DaySummary
            series={series}
            days={availableDays}
            day={selectedDay}
            cards={SUPPORT_DAY_CARDS}
            charts={SUPPORT_DAY_CHARTS}
            previous={previous}
            subtitle={
              groupSeries
                ? `${data.activeGroupName} · lo de ese día, lo que va del mes y cómo se compara con el día anterior`
                : 'Todos los grupos · este mes se analizó antes de que la serie se abriera por equipo'
            }
          />
        </Section>

        <Section
          id="grupo"
          title="El grupo"
          description="Cuánto entró y cómo terminó, en qué se fue el tiempo, dónde se concentra según la dimensión de la barra superior y qué lo empuja. Pulsa un valor para ver su desglose; las tablas completas están en Results."
          scope={
            data.activeGroupName
              ? `${data.activeGroupName} · al día ${breakdown.resolvedDay || '—'}`
              : undefined
          }
          icon={<Layers />}
        >
          <DayBreakdownStatus {...breakdown} />
          <SupportAnalyticsView data={data} dimension={dimension} />
        </Section>
      </div>
    </AppLayout>
  );
}
