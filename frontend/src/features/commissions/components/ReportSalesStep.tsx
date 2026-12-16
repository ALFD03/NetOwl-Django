import type { ReactNode } from 'react';

import type { useCommissionsReport } from '../hooks/useCommissionsReport';
import { formatDateValue, monthName, nextMonth } from '../lib/format';
import type { CommissionReport, CommissionSale, SaleTier } from '../types';
import { ManualSalesPanel } from './ManualSalesPanel';
import { MonthPromoTable } from './MonthPromoTable';
import { PreviousPromoTable } from './PreviousPromoTable';
import { ReviewTable } from './ReviewTable';
import { SalesTable } from './SalesTable';

export type SalesView = 'revision' | 'promo_anterior' | 'promo' | 'manuales' | 'todas';

export const salesViewTier: Partial<Record<SalesView, SaleTier>> = {
  promo_anterior: 'promo_anterior',
  promo: 'promo',
};

interface Props {
  report: CommissionReport;
  editable: boolean;
  view: SalesView;
  onViewChange: (view: SalesView) => void;
  sales?: CommissionSale[];
  loadingContent: ReactNode;
  actions: Pick<
    ReturnType<typeof useCommissionsReport>,
    'saving' | 'decide' | 'addManual' | 'removeManual'
  >;
}

export function ReportSalesStep({
  report,
  editable,
  view,
  onViewChange,
  sales,
  loadingContent,
  actions,
}: Props) {
  const { period } = report;
  const toConfirm = report.summary.promo_to_confirm ?? 0;
  const tier = salesViewTier[view];
  const tierSales = tier ? (sales?.filter((sale) => sale.tier === tier) ?? []) : [];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-5 py-3">
        <p className="max-w-3xl text-xs text-slate-400">
          {view === 'revision' &&
            'Lo que la primera mensualidad no resuelve: pasó a plan gratuito con la mensualidad pagada, o todas sus mensualidades se cancelaron a menos de 20 días de emitidas. Cuéntala o no la cuentes; si no se cuenta, no se paga.'}
          {view === 'todas' &&
            'Cada venta instalada en el periodo, con su clasificación y quién cobra por ella.'}
          {view === 'promo_anterior' &&
            `Lo instalado en los días promocionales de ${monthName(report.previous?.period ?? '')}: si ya se cobró allí o toca aquí.`}
          {view === 'promo' &&
            `Lo instalado en los días promocionales de ${monthName(period)}: quién adelantó el pago y cuenta ya aquí.`}
          {view === 'manuales' &&
            'Las ventas agregadas a mano: cuentan en este periodo aunque las reglas no las recojan.'}{' '}
          <span className="text-slate-500">
            {report.summary.candidates} en el periodo · {report.summary.valid} válidas ·{' '}
            {report.summary.unpaid} no pagadas · {report.summary.excluded} excluidas
            {report.summary.deferred ? (
              <>
                {' '}
                · {report.summary.deferred} pasan a {monthName(nextMonth(period))}
              </>
            ) : null}
            {report.invoices_imported_at && (
              <> · facturas importadas el {formatDateValue(report.invoices_imported_at)}</>
            )}
          </span>
        </p>
        <div className="inline-flex flex-wrap rounded-xl border border-slate-700/50 bg-surface-primary p-1 text-xs font-bold">
          {(
            [
              ['revision', `Por decidir · ${report.review.length}`, report.summary.review > 0],
              ...(report.summary.previous_promo !== undefined
                ? [
                    [
                      'promo_anterior',
                      `Días promo. ${monthName(report.previous?.period ?? '')} · ${toConfirm ? `${toConfirm} por confirmar` : (report.summary.previous_promo_review ?? 0)}`,
                      toConfirm > 0,
                    ] as const,
                  ]
                : []),
              ...(report.summary.promo !== undefined
                ? [
                    [
                      'promo',
                      `Días promo. ${monthName(period)} · ${report.summary.advanced ?? 0} adelantadas`,
                      false,
                    ] as const,
                  ]
                : []),
              ...(report.manual_sales
                ? [['manuales', `A mano · ${report.manual_sales.length}`, false] as const]
                : []),
              ['todas', 'Todas las ventas', false],
            ] as const
          ).map(([key, label, missing]) => (
            <button
              key={key}
              type="button"
              onClick={() => onViewChange(key)}
              className={`rounded-lg px-3 py-1.5 transition ${
                view === key
                  ? 'bg-sky-500/15 text-sky-300 ring-1 ring-sky-500/40'
                  : missing
                    ? 'text-amber-300 hover:text-white'
                    : 'text-slate-400 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {view === 'revision' && (
        <ReviewTable
          sales={report.review}
          editable={editable}
          saving={actions.saving}
          onDecide={actions.decide}
        />
      )}
      {view === 'manuales' && (
        <ManualSalesPanel
          manual_sales={report.manual_sales ?? []}
          editable={editable}
          saving={actions.saving}
          onAdd={actions.addManual}
          onRemove={(order) => void actions.removeManual(order)}
        />
      )}
      {(view === 'todas' || tier) && !sales && loadingContent}
      {view === 'todas' && sales && <SalesTable sales={sales} />}
      {view === 'promo_anterior' && sales && (
        <PreviousPromoTable
          report={report}
          sales={tierSales}
          editable={editable}
          saving={actions.saving}
          onDecide={actions.decide}
        />
      )}
      {view === 'promo' && sales && <MonthPromoTable report={report} sales={tierSales} />}
    </div>
  );
}
