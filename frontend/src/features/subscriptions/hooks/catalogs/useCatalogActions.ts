import { useState } from 'react';

import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { useOnOpen } from '@/shared/hooks/useOnOpen';
import { catalogsApi, type CatalogPayload } from '@/shared/lib/api/catalogs';

import type { CatalogKind } from '../../types';

type Deletion = { kind: CatalogKind; id: number; name: string };

export function useCatalogActions(
  initialView: string,
  editor: { isEditing: boolean; close: () => void },
) {
  const [view, setView] = useState(initialView);
  const [deleting, setDeleting] = useState<Deletion | null>(null);
  const action = useAsyncAction(
    async (write: () => Promise<string | null>) => ({ message: await write() }),
    {
      successMessage: ({ message }) => message ?? '',
      errorMessage: 'No se pudo guardar el cambio.',
    },
  );
  useOnOpen(editor.isEditing || Boolean(deleting), action.reset);

  const save = async (kind: CatalogKind, payload: CatalogPayload) => {
    const result = await action.run(
      async () => (await catalogsApi.save(kind, payload))?.message ?? null,
    );
    if (result) editor.close();
    return Boolean(result);
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    const result = await action.run(async () => {
      await catalogsApi.remove(deleting.kind, deleting.id);
      return null;
    });
    if (result) setDeleting(null);
  };

  return {
    view,
    setView,
    save,
    deleting,
    setDeleting: (next: Deletion | null) => {
      if (!action.isPending) setDeleting(next);
    },
    confirmDelete,
    closeForms: () => {
      if (!action.isPending) editor.close();
    },
    saving: action.isPending,
    error: action.status?.type === 'error' ? action.status.text : null,
    notice: action.status?.type === 'success' ? action.status.text : null,
    run: action.run,
    setError: (message: string | null) =>
      action.setStatus(message ? { type: 'error', text: message } : null),
  };
}
