/** Columnas y formatos de la página de cambios de plan. */

import { Badge, type Column } from '@/shared/ui';
import { formatTwoDecimals } from '@/shared/utils';
import type { UpgradeWithEvpetClient } from '../../types';

/** Importe con signo y símbolo de dólar, p. ej. `-$287,004.59`. */
export const money = (value: number): string =>
  `${value < 0 ? '-' : ''}$${formatTwoDecimals(Math.abs(value))}`;

/** Importe con signo explícito para variaciones y diferencias. */
export const signedMoney = (value: number): string =>
  `${value > 0 ? '+' : value < 0 ? '-' : ''}$${formatTwoDecimals(Math.abs(value))}`;

export const UPGRADE_EVPET_COLUMNS: Column<UpgradeWithEvpetClient>[] = [
  {
    header: 'Suscripción',
    accessor: (row) => <span className="font-mono text-white">{row.order}</span>,
    sortKey: 'order',
    sticky: true,
  },
  {
    header: 'Cliente',
    accessor: (row) => <span className="text-white">{row.client || '—'}</span>,
    sortKey: 'client',
  },
  {
    header: 'Plan',
    accessor: (row) => row.plan || '—',
    sortKey: 'plan',
  },
  {
    header: 'Estado EVPET',
    accessor: (row) => <Badge tone="green">{row.evpetState || '—'}</Badge>,
    sortKey: 'evpetState',
  },
  {
    header: 'Fecha upgrade',
    accessor: (row) => row.changeDate || '—',
    sortKey: 'changeDate',
  },
  {
    header: 'Diferencia',
    accessor: (row) => (
      <span className="font-mono font-semibold text-emerald-400">{signedMoney(row.difference)}</span>
    ),
    align: 'right',
    sortKey: 'difference',
  },
];
