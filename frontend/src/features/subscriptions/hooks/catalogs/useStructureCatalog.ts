import { useCatalogActions } from './useCatalogActions';
import { useCatalogDialog } from './useCatalogDialog';
import type { CatalogSite, CatalogNamed, CatalogZone } from '../../types';
import { type ZoneDraft, type NameDraft } from '../../lib/catalogDrafts';

import { newZoneDraft } from './productDrafts';

interface Drafts {
  zone: ZoneDraft;
  name: NameDraft;
}

export function useStructureCatalog(sites: CatalogSite[], states: CatalogNamed[], newZone = '') {
  const editor = useCatalogDialog<Drafts>(
    newZone ? { zone: newZoneDraft(sites, states, newZone) } : {},
  );
  const actions = useCatalogActions('zonas', editor);
  const newEmptyZone = () => editor.edit('zone', newZoneDraft(sites, states));
  const editZone = (zone: CatalogZone) =>
    editor.edit('zone', {
      id: zone.id,
      name: zone.name,
      site_id: zone.site_id,
      state_id: zone.state_id,
      technology: zone.technology,
      coordinator_id: zone.coordinator_id,
    });

  const newName = (kind: NameDraft['kind']) => editor.edit('name', { name: '', kind });
  const editName = (kind: NameDraft['kind'], row: CatalogNamed) =>
    editor.edit('name', { id: row.id, name: row.name, kind });

  return {
    ...actions,
    zoneDraft: editor.drafts.zone,
    setZoneDraft: (draft: ZoneDraft) => editor.edit('zone', draft),
    nameDraft: editor.drafts.name,
    setNameDraft: (draft: NameDraft) => editor.edit('name', draft),
    newEmptyZone,
    editZone,
    newName,
    editName,
  };
}
