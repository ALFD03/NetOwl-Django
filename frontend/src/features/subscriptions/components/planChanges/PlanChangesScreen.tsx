/**
 * `/subscriptions/plan-changes/`: cambios de plan (upgrade/downgrade), resumen
 * de clientes EVPET y cruce de upgrades con EVPET activo.
 */

import { ArrowDown, ArrowUp, Coins, DollarSign, PieChart, ShieldCheck, TrendingUp } from 'lucide-react';

import { AppLayout } from '@/shared/layout/AppLayout';
import { MetricCard, SectionHeading } from '@/shared/ui';
import { formatInteger, formatPeriodLabel, formatTwoDecimals } from '@/shared/utils';
import { usePlanChangesPage } from '../../hooks/usePlanChangesPage';
import type { PlanChangesResponse } from '../../types';
import { PlanChangesCharts } from './PlanChangesCharts';
import { PlanChangesEvpetSection } from './PlanChangesEvpetSection';
import { PlanChangesToolbar } from './PlanChangesToolbar';
import { money, signedMoney } from './planChangesColumns';

export function PlanChangesScreen({
  selectedMonth,
  months,
  summary,
  evpetSummary,
  upgradeWithEvpet,
}: PlanChangesResponse) {
  const { monthOptions, changeMonth } = usePlanChangesPage(selectedMonth, months);
  const periodLabel = selectedMonth
    ? `Mes seleccionado: ${formatPeriodLabel(selectedMonth)}`
    : 'Sin meses con movimientos';
  const netColor = summary.netAmount > 0 ? 'green' : summary.netAmount < 0 ? 'red' : 'slate';
  const activePct = evpetSummary.totalSubscriptions > 0
    ? (summary.activeEvpet / evpetSummary.totalSubscriptions) * 100
    : 0;

  return (
    <AppLayout
      toolbar={
        <PlanChangesToolbar
          value={selectedMonth}
          options={monthOptions}
          onChange={changeMonth}
        />
      }
    >
      <div className="space-y-6">
        <section className="space-y-4">
          <SectionHeading
            title="Cambios de plan (Upgrade / Downgrade)"
            subtitle={periodLabel}
            icon={<TrendingUp />}
            accent="brand"
          />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <MetricCard
              label="Upgrades"
              value={formatInteger(summary.upgrades)}
              caption={`${formatInteger(summary.upgradeClients)} clientes`}
              color="green"
              icon={<ArrowUp className="h-4 w-4 text-emerald-400" />}
            />
            <MetricCard
              label="Downgrades"
              value={formatInteger(summary.downgrades)}
              caption={`${formatInteger(summary.downgradeClients)} clientes`}
              color="red"
              icon={<ArrowDown className="h-4 w-4 text-rose-400" />}
            />
            <MetricCard
              label="Impacto neto ($)"
              value={signedMoney(summary.netAmount)}
              color={netColor}
              icon={<Coins className="h-4 w-4 text-slate-400" />}
            />
            <MetricCard
              label="Monto upgrades ($)"
              value={money(summary.upgradeAmount)}
              color="green"
              icon={<DollarSign className="h-4 w-4 text-emerald-400" />}
            />
            <MetricCard
              label="Monto downgrades ($)"
              value={money(summary.downgradeAmount)}
              color="red"
              icon={<DollarSign className="h-4 w-4 text-rose-400" />}
            />
            <MetricCard
              label="Clientes activos EVPET"
              value={formatInteger(summary.activeEvpet)}
              caption={`${formatTwoDecimals(activePct)}% del total`}
              color="blue"
              icon={<ShieldCheck className="h-4 w-4 text-sky-400" />}
            />
          </div>
        </section>

        <section className="space-y-4">
          <SectionHeading
            title="Distribución"
            subtitle={`Clientes EVPET por estado y balance de cambios · ${formatPeriodLabel(selectedMonth)}`}
            icon={<PieChart />}
            accent="blue"
          />
          <PlanChangesCharts
            selectedMonth={selectedMonth}
            summary={summary}
            evpetSummary={evpetSummary}
          />
        </section>

        <section className="space-y-4">
          <SectionHeading
            title="Clientes activos EVPET"
            subtitle="Participación sobre el total vs clientes con upgrade en el mes"
            icon={<ShieldCheck />}
            accent="green"
          />
          <PlanChangesEvpetSection
            selectedMonth={selectedMonth}
            summary={summary}
            evpetSummary={evpetSummary}
            upgradeWithEvpet={upgradeWithEvpet}
          />
        </section>
      </div>
    </AppLayout>
  );
}
