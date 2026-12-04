import { useState } from 'react';

/** Cada página abre un solo formulario a la vez. */
export function useCatalogDialog<T extends object>(initial: Partial<T> = {}) {
  const [drafts, setDrafts] = useState<Partial<T>>(initial);
  const edit = <K extends keyof T>(key: K, value: T[K]) => {
    const next: Partial<T> = {};
    next[key] = value;
    setDrafts(next);
  };
  return {
    drafts,
    edit,
    isEditing: Object.keys(drafts).length > 0,
    close: () => setDrafts({}),
  };
}
