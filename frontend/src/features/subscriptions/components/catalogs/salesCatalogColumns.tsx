import type { Column } from '@/shared/ui';

import type { useSalesCatalog } from '../../hooks/catalogs/useSalesCatalog';
import type {
  CatalogBusinessUnit,
  CatalogMembership,
  CatalogOfficeTarget,
  CatalogSalesTeam,
  CatalogSite,
  SalesRole,
} from '../../types';
import { actionsColumn } from './CatalogCommon';

function currentTarget(tiers: CatalogOfficeTarget[], month: string): CatalogOfficeTarget | null {
  let best: CatalogOfficeTarget | null = null;
  for (const t of tiers) {
    if (t.since && t.since > month) continue;
    if (!best || (best.since || '') <= (t.since || '')) best = t;
  }
  return best;
}

/** El nombre principal y, en gris, los otros con los que Odoo escribe a la misma persona. */
function withOthers(main: string, others: string[]) {
  if (others.length === 0) return main;
  return (
    <>
      {main}
      <span className="text-slate-500"> · también «{others.join('», «')}»</span>
    </>
  );
}

export function salesCatalogColumns(
  c: Pick<
    ReturnType<typeof useSalesCatalog>,
    'editPerson' | 'editUnit' | 'editSite' | 'editOfficeTarget' | 'setDeleting'
  >,
  officeTargets: CatalogOfficeTarget[],
) {
  // El objetivo de ventas que rige este mes para cada coordinadora: el suyo o el general.
  const currentMonth = new Date().toISOString().slice(0, 7);
  const officeOverall = currentTarget(
    officeTargets.filter((other) => other.person_id === null),
    currentMonth,
  );
  const currentOf = (personId: number) =>
    currentTarget(
      officeTargets.filter((other) => other.person_id === personId),
      currentMonth,
    ) ?? officeOverall;
  const membershipColumns = (e: CatalogSalesTeam, role: SalesRole): Column<CatalogMembership>[] => {
    const spec = e.roles.find((r) => r.role === role)!;
    const columns: Column<CatalogMembership>[] = [
      { header: 'Nombre', accessor: 'name', sortKey: 'name' },
      { header: 'Apellido', accessor: 'last_name', sortKey: 'last_name' },
    ];
    if (spec.channel)
      columns.push({
        header: 'Medio',
        accessor: (row) => withOthers(row.channel, row.channel_alias),
        sortKey: 'channel',
      });
    if (spec.supervisor) {
      columns.push({
        header: 'Como supervisor',
        accessor: (row) =>
          withOthers(row.supervisor_channel || '', row.supervisor_alias) || (
            <span className="text-slate-500">= medio</span>
          ),
        sortKey: 'supervisor_channel',
      });
    }
    if (spec.user)
      columns.push({
        header: 'Usuario de Odoo',
        accessor: (row) => withOthers(row.odoo_user, row.user_alias),
        sortKey: 'odoo_user',
      });
    if (spec.site) {
      columns.push({
        header: 'Sites',
        accessor: (row) => row.sites.join(', ') || <span className="text-amber-400">sin site</span>,
        filterable: true,
        filterValue: (row) => row.sites.join(', ') || 'Sin site',
      });
      columns.push({
        header: `Objetivo ${currentMonth}`,
        accessor: (row) => {
          const current = currentOf(row.person_id);
          if (!current) return <span className="text-slate-500">sin objetivo</span>;
          return `${current.ventas} ventas${current.person_id === null ? ' (general)' : ''}`;
        },
        align: 'right',
      });
    }
    if (spec.manager) {
      columns.push({
        header: 'Responde a',
        accessor: (row) => row.manager || <span className="text-amber-400">sin asignar</span>,
        sortKey: 'manager',
        filterable: true,
        filterValue: (row) => row.manager || 'Sin asignar',
      });
    }
    if (spec.units)
      columns.push({ header: 'Unidades', accessor: (row) => row.units.join(', ') || '—' });
    columns.push(
      actionsColumn<CatalogMembership>(c.editPerson, (row) =>
        c.setDeleting({
          kind: 'membresias',
          id: row.id,
          name: `${row.name} ${row.last_name} de ${e.name}`,
        }),
      ),
    );
    return columns;
  };

  const unitColumns: Column<CatalogBusinessUnit>[] = [
    { header: 'Unidad', accessor: 'name', sortKey: 'name' },
    {
      header: 'Equipos',
      accessor: (row) => row.teams.join(', ') || '—',
      filterable: true,
      filterValue: (row) => row.teams.join(', ') || 'Ninguno',
    },
    {
      header: 'Quién la lleva',
      accessor: (row) =>
        row.owners.length ? (
          row.owners.map((r) => `${r.person} (${r.role_label}, ${r.equipo})`).join(' · ')
        ) : (
          <span className="text-slate-500">— nadie</span>
        ),
    },
    { header: 'Zonas', accessor: 'zones', align: 'right', sortKey: 'zones' },
    actionsColumn<CatalogBusinessUnit>(c.editUnit, (row) =>
      c.setDeleting({ kind: 'coordinadores', id: row.id, name: row.name }),
    ),
  ];

  const siteColumns: Column<CatalogSite>[] = [
    { header: 'Site', accessor: 'name', sortKey: 'name' },
    { header: 'Orden', accessor: 'order', align: 'right', sortKey: 'order' },
    { header: 'Equipos', accessor: (row) => row.teams.join(', ') || '—' },
    { header: 'Zonas', accessor: 'zones', align: 'right', sortKey: 'zones' },
    actionsColumn<CatalogSite>(c.editSite, (row) =>
      c.setDeleting({ kind: 'sites', id: row.id, name: row.name }),
    ),
  ];

  const officeTargetColumns: Column<CatalogOfficeTarget>[] = [
    {
      header: 'Para',
      accessor: (row) => row.person || <span className="font-semibold text-sky-300">General</span>,
      sortKey: 'person',
      filterable: true,
      filterValue: (row) => row.person || 'General',
    },
    { header: 'Desde', accessor: (row) => row.since || 'siempre', sortKey: 'since' },
    { header: 'Ventas al mes', accessor: 'ventas', align: 'right', sortKey: 'ventas' },
    { header: 'Nota', accessor: (row) => row.note || <span className="text-slate-600">—</span> },
    {
      header: 'Actualizado',
      accessor: (row) => `${row.updated_at}${row.updated_by ? ` · ${row.updated_by}` : ''}`,
      sortKey: 'updated_at',
    },
    actionsColumn<CatalogOfficeTarget>(c.editOfficeTarget, (row) =>
      c.setDeleting({
        kind: 'objetivos_oficina',
        id: row.id,
        name: `el objetivo de ventas ${row.person ? `de ${row.person}` : 'general'} ${row.since ? `desde ${row.since}` : 'desde siempre'}`,
      }),
    ),
  ];

  return { membershipColumns, unitColumns, siteColumns, officeTargetColumns };
}
