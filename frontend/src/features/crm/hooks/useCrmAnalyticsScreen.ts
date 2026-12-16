import { useState } from 'react';

import type { CrmDimensionKey } from '@/shared/constants/labels';
import { useDayCuts } from '@/shared/hooks/useDayCuts';
import { useDayPayload } from '@/shared/hooks/useDayPayload';
import { CRM_DAY_METRICS_URL } from '@/shared/lib/api/crm';
import { useVisit } from '@/shared/page/PageData';

import type { CrmAnalyticsProps, CrmDayPayload } from '../types';
import { useCrmAnalytics } from './useCrmAnalytics';

export function useCrmAnalyticsScreen(props: CrmAnalyticsProps) {
  const visit = useVisit();
  const { periods = [], selectedPeriod = '', dayMetrics } = props;
  const [selectedDimension, setSelectedDimension] = useState<CrmDimensionKey>('sucursal');

  const { availableDays, totalDays, selectedDay, selectDay } = useDayCuts(dayMetrics);

  const breakdown = useDayPayload<CrmDayPayload>({
    url: CRM_DAY_METRICS_URL,
    period: selectedPeriod,
    day: selectedDay,
    days: availableDays,
    // El día que la vista ya resolvió llega en los props: sembrarlo evita pedir
    // de vuelta lo que acaba de llegar.
    initial: dayMetrics?.day
      ? {
          day: dayMetrics.day,
          payload: {
            global: props.globalData ?? {},
            dimensions: props.dimensionsData ?? [],
          },
        }
      : null,
  });

  // Lo que está en pantalla: el último día resuelto, o el cierre si el mes no
  // tiene cortes.
  const { payload, resolvedDay } = breakdown;
  const dimensionsData = payload?.dimensions ?? props.dimensionsData ?? [];

  const { rows, globalData, healthCards, rankingCards } = useCrmAnalytics(
    {
      ...props,
      dimensionsData,
      globalData: payload?.global ?? props.globalData,
    },
    selectedDimension,
  );

  /** Al cambiar de mes se suelta el día: el del mes anterior no significa nada aquí. */
  const handlePeriodChange = (period: string) => visit({ period });

  return {
    periods,
    selectedPeriod,
    dayMetrics,
    availableDays,
    totalDays,
    selectedDay,
    selectDay,
    selectedDimension,
    setSelectedDimension,
    handlePeriodChange,
    dimensionsData,
    rows,
    globalData,
    healthCards,
    rankingCards,
    breakdown,
    exportDay: payload ? resolvedDay : 0,
  };
}
