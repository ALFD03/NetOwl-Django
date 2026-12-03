import { Button } from '../primitives';
import { StatusMessage } from './StatusMessage';

interface Props {
  loading: boolean;
  error?: string;
  resolvedDay: number;
  retry: () => void;
}

export function DayBreakdownStatus({ loading, error, resolvedDay, retry }: Props) {
  if (!loading && !error && !resolvedDay) return null;
  const shown = resolvedDay ? ` Mostrando el desglose del día ${resolvedDay}.` : '';
  return (
    <div className="flex flex-wrap items-center gap-2">
      <StatusMessage
        status={{
          type: error ? 'error' : 'info',
          text: error ? error + shown : loading ? 'Cargando desglose.' + shown : shown.trim(),
        }}
      />
      {error && (
        <Button size="sm" variant="outline" onClick={retry}>
          Reintentar
        </Button>
      )}
    </div>
  );
}
