import type { ReactNode } from 'react';
import { Calendar } from 'lucide-react';

import { PeriodSelector } from '../inputs';
import { ActionBar } from './ActionBar';

interface Props {
  periods: string[];
  selectedPeriod: string;
  onPeriodChange: (period: string) => void;
  children: ReactNode;
}

export function AnalyticsFilters({ periods, selectedPeriod, onPeriodChange, children }: Props) {
  return (
    <ActionBar>
      <PeriodSelector
        label="Periodo"
        icon={<Calendar className="h-4 w-4 text-brand" />}
        value={selectedPeriod}
        options={periods}
        onChange={onPeriodChange}
      />
      {children}
    </ActionBar>
  );
}
