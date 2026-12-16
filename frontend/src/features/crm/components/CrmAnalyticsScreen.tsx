import { AppLayout } from '@/shared/layout/AppLayout';
import { DayBreakdownStatus, DayProgressBar } from '@/shared/ui';
import { DaySummary } from '@/shared/ui/metrics/charts';

import { useCrmAnalyticsScreen } from '../hooks/useCrmAnalyticsScreen';
import { CRM_DAY_CARDS, CRM_DAY_CHARTS } from '../lib/crmDaySummary';
import type { CrmAnalyticsProps } from '../types';
import { CrmAnalyticsView } from './CrmAnalyticsView';
import { CampaignsExportButton } from './analytics/CampaignsExportButton';
import { CrmAnalyticsFilters } from './analytics/CrmAnalyticsFilters';

export function CrmAnalyticsScreen(props: CrmAnalyticsProps) {
  const {
    periods,
    selectedPeriod,
    dayMetrics,
    selectedDimension,
    setSelectedDimension,
    availableDays,
    totalDays,
    selectedDay,
    selectDay,
    handlePeriodChange,
    dimensionsData,
    rows,
    globalData,
    healthCards,
    rankingCards,
    breakdown,
    exportDay,
  } = useCrmAnalyticsScreen(props);

  return (
    <AppLayout
      toolbar={
        <>
          <CrmAnalyticsFilters
            periods={periods}
            selectedPeriod={selectedPeriod}
            onPeriodChange={handlePeriodChange}
            selectedDimension={selectedDimension}
            onDimensionChange={setSelectedDimension}
          />
          {availableDays.length > 0 && (
            <div className="mb-8">
              <DayProgressBar
                availableDays={availableDays}
                monthPeriod={dayMetrics?.month}
                daysInMonth={totalDays}
                selectedDay={selectedDay}
                onSelect={selectDay}
              />
            </div>
          )}
        </>
      }
    >
      <div className="space-y-6">
        <DaySummary
          series={dayMetrics?.series}
          days={availableDays}
          day={selectedDay}
          cards={CRM_DAY_CARDS}
          charts={CRM_DAY_CHARTS}
          previous={
            dayMetrics?.previous_month
              ? { month: dayMetrics.previous_month, series: dayMetrics.previous_series }
              : undefined
          }
        />

        <DayBreakdownStatus {...breakdown} />
        {(!selectedDay || exportDay > 0) && (
          <CampaignsExportButton
            dimensions={dimensionsData}
            period={selectedPeriod}
            day={exportDay}
          />
        )}
        <CrmAnalyticsView
          globalData={globalData}
          rows={rows}
          healthCards={healthCards}
          rankingCards={rankingCards}
          selectedDimension={selectedDimension}
          selectedPeriod={selectedPeriod}
        />
      </div>
    </AppLayout>
  );
}
