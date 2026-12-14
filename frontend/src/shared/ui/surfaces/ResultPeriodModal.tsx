import type { ReactNode } from 'react';
import { Table2 } from 'lucide-react';

import { getApiErrorMessage } from '@/shared/lib/api/client';
import { formatPeriodLabel } from '@/shared/utils';
import { EmptyState, LoadingState } from '../feedback';
import { Button } from '../primitives';
import { Modal } from './Modal';

interface Props {
  period: string | null;
  subtitle: string;
  onClose: () => void;
  loading: boolean;
  error: Error | null;
  retry: () => void;
  children?: ReactNode;
}

export function ResultPeriodModal({
  period,
  subtitle,
  onClose,
  loading,
  error,
  retry,
  children,
}: Props) {
  return (
    <Modal
      isOpen={Boolean(period)}
      onClose={onClose}
      title={`Detalle del período: ${formatPeriodLabel(period ?? '')}`}
      subtitle={subtitle}
      icon={<Table2 className="h-5 w-5 text-brand" />}
      theme="blue"
      size="wide"
    >
      {error ? (
        <EmptyState
          title="No se pudo cargar el detalle"
          description={getApiErrorMessage(error, 'No se pudo consultar este período.')}
          tone="warning"
          action={<Button onClick={retry}>Reintentar</Button>}
        />
      ) : loading ? (
        <LoadingState message="Cargando cierre…" />
      ) : (
        (children ?? <EmptyState title="No hay un cierre disponible para este período." />)
      )}
    </Modal>
  );
}
