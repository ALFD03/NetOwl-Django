/** Filtros de Analytics: periodo y dimensión. Ambos se resuelven en cliente. */

import { DIMENSION_LABELS } from '@/shared/constants/labels';
import { AnalyticsFilters, ToggleGroup } from '@/shared/ui';

export type DimensionKey = keyof typeof DIMENSION_LABELS;

const DIMENSION_OPTIONS = Object.entries(DIMENSION_LABELS).map(([key, label]) => ({ key, label }));

interface Props {
  periods: string[];
  selectedPeriod: string;
  onPeriodChange: (period: string) => void;
  selectedDimension: DimensionKey;
  onDimensionChange: (dimension: DimensionKey) => void;
}

export function SubscriptionAnalyticsFilters({
  periods,
  selectedPeriod,
  onPeriodChange,
  selectedDimension,
  onDimensionChange,
}: Props) {
  return (
    <AnalyticsFilters
      periods={periods}
      selectedPeriod={selectedPeriod}
      onPeriodChange={onPeriodChange}
    >
      <ToggleGroup
        label="Dimensión"
        options={DIMENSION_OPTIONS}
        activeKey={selectedDimension}
        onChange={(key) => onDimensionChange(key as DimensionKey)}
      />
    </AnalyticsFilters>
  );
}
