/**
 * Estado de la página de cambios de plan: los meses con movimientos y el cambio
 * de mes visitado. El periodo va en la URL (`?month=YYYY-MM`) y `apiPage` vuelve
 * a pedir la página al cambiarlo.
 */

import { useMemo } from 'react';

import { useVisit } from '@/shared/page/PageData';
import type { SelectOption } from '@/shared/ui';
import { formatPeriodLabel } from '@/shared/utils';

export function usePlanChangesPage(selectedMonth: string, months: string[]) {
  const visit = useVisit();

  const monthOptions = useMemo<SelectOption[]>(
    () =>
      [...new Set(months)]
        .sort((left, right) => right.localeCompare(left))
        .map((month) => ({ value: month, label: formatPeriodLabel(month) })),
    [months],
  );

  const changeMonth = (month: string) => {
    if (month && month !== selectedMonth) visit({ month });
  };

  return { monthOptions, changeMonth };
}
