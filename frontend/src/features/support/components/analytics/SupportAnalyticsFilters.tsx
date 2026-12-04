/** Filtros de Analytics de soporte: periodo, grupo de trabajo y dimensión. */

import { AnalyticsFilters, ToggleGroup } from '@/shared/ui';
import { formatInteger } from '@/shared/utils';
import { SUPPORT_DIMENSION_LABELS } from '../../lib/supportMetrics';
import { SUPPORT_DIMENSIONS, type SupportDimension, type SupportGroupOption } from '../../types';

interface Props extends BreakdownFiltersProps {
  periods: string[];
  selectedPeriod: string;
  /** The period refetches from the server; group and dimension are local. */
  onPeriodChange: (period: string) => void;
}

interface BreakdownFiltersProps {
  groups: SupportGroupOption[];
  selectedGroup: string;
  onGroupChange: (group: string) => void;
  selectedDimension: SupportDimension;
  onDimensionChange: (dimension: SupportDimension) => void;
}

export function SupportAnalyticsFilters({
  periods,
  selectedPeriod,
  onPeriodChange,
  ...breakdown
}: Props) {
  return (
    <AnalyticsFilters
      periods={periods}
      selectedPeriod={selectedPeriod}
      onPeriodChange={onPeriodChange}
    >
      <SupportBreakdownFilters {...breakdown} />
    </AnalyticsFilters>
  );
}

export function SupportBreakdownFilters({
  groups,
  selectedGroup,
  onGroupChange,
  selectedDimension,
  onDimensionChange,
}: BreakdownFiltersProps) {
  return (
    <>
      {groups.length > 0 && (
        <ToggleGroup
          label="Grupo"
          options={groups.map((group) => ({
            key: group.key,
            label: `${group.label} · ${formatInteger(group.totalTickets)}`,
          }))}
          activeKey={selectedGroup}
          onChange={onGroupChange}
        />
      )}

      <ToggleGroup
        label="Dimensión"
        options={SUPPORT_DIMENSIONS.map((key) => ({ key, label: SUPPORT_DIMENSION_LABELS[key] }))}
        activeKey={selectedDimension}
        onChange={(key) => onDimensionChange(key as SupportDimension)}
      />
    </>
  );
}
