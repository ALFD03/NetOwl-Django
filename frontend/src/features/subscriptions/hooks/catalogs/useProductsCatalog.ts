import { useCatalogActions } from './useCatalogActions';
import { useCatalogDialog } from './useCatalogDialog';
import type { CatalogPlan, CatalogRegulatoryPlan } from '../../types';
import { type PlanDraft, type RegulatoryDraft } from '../../lib/catalogDrafts';

import { newPlanDraft } from './productDrafts';

const EMPTY_REGULATORY: RegulatoryDraft = {
  name: '',
  technology: 'FTTH',
  person_type: 'nat',
  data_mbps: 0,
  price: 0,
  has_tv: false,
  is_transport: false,
  notes: '',
};

interface Drafts {
  plan: PlanDraft;
  regulator: RegulatoryDraft;
}

export function useProductsCatalog(newPlan = '') {
  const editor = useCatalogDialog<Drafts>(newPlan ? { plan: newPlanDraft(newPlan) } : {});
  const actions = useCatalogActions('planes', editor);
  const newEmptyPlan = () => editor.edit('plan', newPlanDraft());
  const editPlan = (plan: CatalogPlan) => editor.edit('plan', { ...plan });

  const newRegulator = () => editor.edit('regulator', { ...EMPTY_REGULATORY });
  // `planes` se queda fuera a propósito: es un conteo que calcula el servidor,
  // no un campo del formulario, y mandarlo de vuelta sería enviar un dato que
  // el backend ignora y que aquí solo confunde.
  const editRegulator = (row: CatalogRegulatoryPlan) =>
    editor.edit('regulator', {
      id: row.id,
      name: row.name,
      technology: row.technology,
      person_type: row.person_type,
      data_mbps: row.data_mbps,
      price: row.price,
      has_tv: row.has_tv,
      is_transport: row.is_transport,
      notes: row.notes,
    });

  return {
    ...actions,
    planDraft: editor.drafts.plan,
    setPlanDraft: (draft: PlanDraft) => editor.edit('plan', draft),
    regulatorDraft: editor.drafts.regulator,
    setRegulatorDraft: (draft: RegulatoryDraft) => editor.edit('regulator', draft),
    newEmptyPlan,
    editPlan,
    newRegulator,
    editRegulator,
  };
}
