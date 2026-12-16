import type { Column } from './DataTable';

export const ALL_VALUES = '__todos__';

export interface SortConfig {
  header: string;
  direction: 'asc' | 'desc';
}

function readFilterValue<T>(column: Column<T>, row: T): string {
  if (column.filterValue) return column.filterValue(row);
  const key = column.sortKey ?? (column.accessor as keyof T);
  return String((row as Record<string, unknown>)[String(key)] ?? '').trim();
}

/** Las opciones salen de todas las filas para que los filtros sigan siendo independientes. */
export function getFilterOptions<T>(rows: T[], columns: Column<T>[]) {
  return Object.fromEntries(
    columns.map((column) => {
      const values = new Set(rows.map((row) => readFilterValue(column, row)).filter(Boolean));
      return [column.header, [...values].sort((left, right) => left.localeCompare(right, 'es'))];
    }),
  );
}

export function processRows<T>(
  rows: T[],
  columns: Column<T>[],
  filterColumns: Column<T>[],
  filters: Record<string, string>,
  search: string,
  sort: SortConfig | null,
): T[] {
  const active = filterColumns.filter(
    ({ header }) => filters[header] && filters[header] !== ALL_VALUES,
  );
  const query = search.toLowerCase();
  const filtered = rows.filter(
    (row) =>
      active.every((column) => readFilterValue(column, row) === filters[column.header]) &&
      (!query ||
        Object.values(row as Record<string, unknown>).some((value) =>
          String(value ?? '')
            .toLowerCase()
            .includes(query),
        )),
  );

  const column = columns.find(({ header }) => header === sort?.header);
  if (!column || !sort) return filtered;

  const key = column.sortKey ?? (column.accessor as keyof T);
  const readSortValue = (row: T) => {
    const value = column.sortValue ? column.sortValue(row) : row[key];
    return typeof value === 'number' ? value : String(value ?? '');
  };
  const direction = sort.direction === 'asc' ? 1 : -1;
  return filtered.sort((left, right) => {
    const a = readSortValue(left);
    const b = readSortValue(right);
    return a < b ? -direction : a > b ? direction : 0;
  });
}
