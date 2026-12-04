import type { ReactNode } from 'react';

import { Button } from '../primitives';

interface Props {
  onCancel: () => void;
  note?: ReactNode;
  children: ReactNode;
}

export function ModalFooter({ onCancel, note, children }: Props) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-800 pt-4">
      {note && <span className="mr-auto text-xs text-slate-400">{note}</span>}
      <Button type="button" size="sm" variant="outline" onClick={onCancel}>
        Cancelar
      </Button>
      {children}
    </div>
  );
}
