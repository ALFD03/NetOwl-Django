import { useCatalogActions } from './useCatalogActions';
import { useCatalogDialog } from './useCatalogDialog';
import { catalogsApi } from '@/shared/lib/api/catalogs';
import type {
  CatalogSite,
  CatalogNamed,
  SalesRole,
  CatalogArea,
  CatalogIgnoredProduct,
  CatalogSalesPerson,
} from '../../types';
import {
  membershipSince,
  type PlanDraft,
  type ZoneDraft,
  type MembershipDraft,
  type IgnoredDraft,
} from '../../lib/catalogDrafts';

import { newPlanDraft, newZoneDraft } from './productDrafts';

interface Drafts {
  plan: PlanDraft;
  zone: ZoneDraft;
  person: MembershipDraft;
  ignored: IgnoredDraft;
}

export function useNotificationsCatalog(sites: CatalogSite[], states: CatalogNamed[]) {
  const editor = useCatalogDialog<Drafts>();
  const actions = useCatalogActions('pendientes', editor);
  const createPlanFrom = (name: string) => editor.edit('plan', newPlanDraft(name));
  const createZoneFrom = (name: string) => editor.edit('zone', newZoneDraft(sites, states, name));
  const createPersonFrom = (literal: string, role: SalesRole, teamId: number, team: string) =>
    editor.edit('person', membershipSince(literal, role, teamId, team));
  const ignore = (area: CatalogArea, name: string) =>
    actions.save('ignorados', { name, note: '', area });

  const newIgnored = (area: CatalogArea) => editor.edit('ignored', { name: '', note: '', area });
  const editIgnored = (row: CatalogIgnoredProduct) =>
    editor.edit('ignored', { id: row.id, name: row.name, note: row.note, area: row.area });

  const registerPeople = async (
    literals: string[],
    role: SalesRole,
    teamId: number,
    team: string,
  ) => {
    let saved = 0;
    await actions.run(async () => {
      const response = await catalogsApi.saveBatch(
        'membresias',
        literals.map((literal) => ({ ...membershipSince(literal, role, teamId, team) })),
      );
      saved = response.saved.length;
      if (response.errors.length) {
        const shown = 5;
        const detail = response.errors
          .slice(0, shown)
          .map((error) => `${error.name}: ${error.message}`)
          .join(' · ');
        const remaining = response.errors.length - shown;
        throw new Error(
          `${response.message} No entraron: ${detail}${remaining > 0 ? ` · y ${remaining} más` : ''}`,
        );
      }
      return response.message;
    });
    return saved;
  };

  const linkName = (
    person: CatalogSalesPerson,
    literal: string,
    columns: ('channel_alias' | 'supervisor_alias' | 'user_alias')[],
  ) =>
    actions.save('personas', {
      id: person.id,
      name: person.name,
      last_name: person.last_name,
      ...Object.fromEntries(columns.map((c) => [c, [...person[c], literal]])),
    });

  return {
    ...actions,
    planDraft: editor.drafts.plan,
    setPlanDraft: (draft: PlanDraft) => editor.edit('plan', draft),
    zoneDraft: editor.drafts.zone,
    setZoneDraft: (draft: ZoneDraft) => editor.edit('zone', draft),
    personDraft: editor.drafts.person,
    setPersonDraft: (draft: MembershipDraft) => editor.edit('person', draft),
    ignoredDraft: editor.drafts.ignored,
    setIgnoredDraft: (draft: IgnoredDraft) => editor.edit('ignored', draft),
    newIgnored,
    editIgnored,
    createPlanFrom,
    createZoneFrom,
    createPersonFrom,
    ignore,
    registerPeople,
    linkName,
  };
}
