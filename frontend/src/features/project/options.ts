export const ACTIVITIES = [
  { value: 'installations', label: 'Instalaciones', doneLabel: 'Instaladas' },
  { value: 'assistance', label: 'Asistencias técnicas', doneLabel: 'Finalizadas' },
] as const;

export const activityOptions = ACTIVITIES.map(({ value, label }) => ({ key: value, label }));

export const outcomeColors = { done: 'green', cancelled: 'red', pending: 'yellow' } as const;
