import type { ProjectDimension } from './types';

export const ACTIVITIES = [
  { value: 'installations', label: 'Instalaciones', doneLabel: 'Instaladas' },
  { value: 'assistance', label: 'Asistencias técnicas', doneLabel: 'Finalizadas' },
] as const;

export const activityOptions = ACTIVITIES.map(({ value, label }) => ({ key: value, label }));

export const outcomeColors = { done: 'green', cancelled: 'red', pending: 'yellow' } as const;

export const dimensionOptions = [
  { value: 'site', label: 'Site' },
  { value: 'zone', label: 'Zona' },
  { value: 'branch', label: 'Sucursal' },
  { value: 'crew', label: 'Cuadrilla' },
] satisfies { value: ProjectDimension; label: string }[];
