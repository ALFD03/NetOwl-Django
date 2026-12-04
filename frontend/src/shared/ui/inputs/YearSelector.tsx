/** Selector del año de un dashboard. */

import { useMemo } from 'react';
import { CalendarRange } from 'lucide-react';

import { FilterField, FILTER_TRIGGER_CLASS } from './FilterField';
import { SelectMenu } from './SelectMenu';

interface YearSelectorProps {
  value: string;
  /** Los años con periodos calculados, del más reciente al más antiguo. */
  options: string[];
  onChange: (year: string) => void;
}

export function YearSelector({ value, options, onChange }: YearSelectorProps) {
  const choices = useMemo(() => options.map((year) => ({ value: year, label: year })), [options]);

  return (
    <FilterField label="Año" icon={<CalendarRange className="h-4 w-4 text-brand" />}>
      <SelectMenu
        value={value}
        options={choices}
        onChange={onChange}
        placeholder="Sin periodos"
        aria-label="Año"
        panelWidth={160}
        className={FILTER_TRIGGER_CLASS}
      />
    </FilterField>
  );
}
