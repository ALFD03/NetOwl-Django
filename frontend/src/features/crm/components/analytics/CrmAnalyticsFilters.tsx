/** Filtros de Analytics de CRM: periodo, dimensión y métrica. */


import { AnalyticsFilters, ToggleGroup } from '@/shared/ui';
import { CRM_DIMENSION_LABELS, type CrmDimensionKey } from '@/shared/constants/labels';

const DIMENSION_OPTIONS = Object.entries(CRM_DIMENSION_LABELS).map(([key, label]) => ({ key, label }));

interface Props {
  periods: string[];
  selectedPeriod: string;
  /** Changing the period refetches from the server; the dimension is local. */
  onPeriodChange: (period: string) => void;
  selectedDimension: CrmDimensionKey;
  onDimensionChange: (dimension: CrmDimensionKey) => void;
}

export function CrmAnalyticsFilters({
  periods,
  selectedPeriod,
  onPeriodChange,
  selectedDimension,
  onDimensionChange,
}: Props) {
  return (
    <AnalyticsFilters periods={periods} selectedPeriod={selectedPeriod} onPeriodChange={onPeriodChange}>
      <ToggleGroup
        label="Dimensión"
        options={DIMENSION_OPTIONS}
        activeKey={selectedDimension}
        onChange={(key) => onDimensionChange(key as CrmDimensionKey)}
      />
    </AnalyticsFilters>
  );
}
