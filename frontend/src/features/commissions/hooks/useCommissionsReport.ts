import { useState } from 'react';
import { queryOptions, useQuery, useQueryClient } from '@tanstack/react-query';

import { getApiErrorMessage } from '@/shared/lib/api/client';
import { commissionsApi } from '@/shared/lib/api/commissions';
import type { ReviewDecision, BolivarRate, CommissionSale } from '../types';
import { useVisit } from '@/shared/page/PageData';

/**
 * Estado del informe de comisiones.
 *
 * El detalle de ventas se carga al abrir la revisión o el desglose, o al exportar.
 * Las tres entradas comparten la misma consulta por periodo.
 */
export function useCommissionsReport(period: string, needsSales: boolean) {
  const visit = useVisit();
  const client = useQueryClient();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rate = useQuery({
    queryKey: ['commissions', 'current-rate'],
    queryFn: commissionsApi.currentRate,
    staleTime: 5 * 60_000,
  });
  const todayRate: BolivarRate | null = rate.data ?? (rate.error
    ? { rate: null, source: getApiErrorMessage(rate.error, 'No se pudo consultar.') }
    : null);
  const salesOptions = queryOptions({
    queryKey: ['commissions', 'sales', period],
    queryFn: ({ signal }) => commissionsApi.sales<CommissionSale>(period, signal),
  });
  const salesQuery = useQuery({ ...salesOptions, enabled: needsSales });
  const sales = salesQuery.data;
  const salesError = salesQuery.error
    ? getApiErrorMessage(salesQuery.error, 'No se pudo cargar el detalle de ventas.')
    : null;

  /** Ejecuta una escritura; si sale bien, el informe llega solo y el detalle se vuelve a pedir. */
  const write = async (action: () => Promise<unknown>, message: string) => {
    setSaving(true);
    setError(null);
    try {
      await action();
      void client.invalidateQueries({ queryKey: salesOptions.queryKey, refetchType: 'none' });
      return true;
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, message));
      return false;
    } finally {
      setSaving(false);
    }
  };

  return {
    sales, salesError,
    loadSales: () => client.fetchQuery(salesOptions),
    retrySales: () => void salesQuery.refetch(),
    todayRate,
    saving, error, setError,
    savePeriod: (body: { period: string; promo_start: string; start?: string; advance_cutoff?: string }) =>
      write(() => commissionsApi.savePeriod(body), 'No se pudo guardar el periodo.'),
    closePeriod: () => write(() => commissionsApi.closePeriod(period), 'No se pudo cerrar el periodo.'),
    reopen: (reason: string, confirmation: string) =>
      write(() => commissionsApi.reopen(period, reason, confirmation), 'No se pudo reabrir el periodo.'),
    /** Tras borrarlo, el periodo ya no existe: se vuelve a la página sin él, no se recarga. */
    deleteDraft: async (confirmation: string) => {
      setSaving(true);
      setError(null);
      try {
        await commissionsApi.deleteDraft(period, confirmation);
        client.removeQueries({ queryKey: salesOptions.queryKey });
        visit({}, { remount: true });
        return true;
      } catch (err: unknown) {
        setError(getApiErrorMessage(err, 'No se pudo borrar el informe.'));
        return false;
      } finally {
        setSaving(false);
      }
    },
    decide: (orders: string[], decision: '' | ReviewDecision) =>
      write(
        () => commissionsApi.saveReview({ period, orders, decision }),
        'No se pudo guardar la decisión.',
      ),
    addManual: (orders: string[], note: string) =>
      write(() => commissionsApi.addManual({ period, orders, note }), 'No se pudo agregar la venta.'),
    removeManual: (order: string) =>
      write(() => commissionsApi.removeManual(period, order), 'No se pudo quitar la venta.'),
    saveCompliance: (personId: number, value: number | null) =>
      write(
        () => commissionsApi.saveIndicator({ period, person_id: personId, compliance_pct: value }),
        'No se pudo guardar el cumplimiento.',
      ),
    saveGrowth: (personId: number, value: number | null) =>
      write(
        () => commissionsApi.saveIndicator({ period, person_id: personId, growth_pct: value }),
        'No se pudo guardar el crecimiento.',
      ),
  };
}
