import type { PlanDraft, ZoneDraft } from '../../lib/catalogDrafts';
import type { CatalogSite, CatalogNamed } from '../../types';

export const newPlanDraft = (name = ''): PlanDraft => ({
  name,
  tariff: '',
  technology: 'FTTH',
  person_type: 'nat',
  reference: '',
  has_tv: false,
  data_mbps: 0,
  price: 0,
  declare_in_eta: true,
  sme_commission_pct: null,
  regulator_plan_id: null,
  regulator_plan: '',
});

export function newZoneDraft(sites: CatalogSite[], states: CatalogNamed[], name = ''): ZoneDraft {
  return {
    name,
    site_id: sites[0]?.id ?? null,
    state_id: states[0]?.id ?? null,
    technology: 'FTTH',
    coordinator_id: null,
  };
}
