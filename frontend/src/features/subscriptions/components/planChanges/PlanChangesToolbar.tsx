/** Barra de filtros de la página de cambios de plan. */

import { Calendar } from 'lucide-react';

import { FILTER_TRIGGER_CLASS, FilterField, SelectMenu, type SelectOption } from '@/shared/ui';

interface Props {
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
}

export function PlanChangesToolbar({ value, options, onChange }: Props) {
  return (
    <FilterField label="Mes de cambio" icon={<Calendar className="h-4 w-4 text-brand" />}>
      <SelectMenu
        value={value}
        options={options}
        onChange={onChange}
        placeholder="Sin meses con movimientos"
        aria-label="Mes de cambio"
        panelWidth={220}
        className={FILTER_TRIGGER_CLASS}
      />
    </FilterField>
  );
}
