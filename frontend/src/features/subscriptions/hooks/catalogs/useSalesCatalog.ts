import { useCatalogActions } from './useCatalogActions';
import { useCatalogDialog } from './useCatalogDialog';
import type {
  CatalogSite,
  SalesRole,
  CatalogMembership,
  CatalogRoleCondition,
  CatalogBusinessUnit,
  CatalogOfficeTarget,
  CatalogTargetLevel,
  CatalogTarget,
  CatalogMonthTarget,
  TargetsTrafficLight,
} from '../../types';
import {
  membershipSince,
  type SiteDraft,
  type MembershipDraft,
  type ConditionDraft,
  type UnitDraft,
  type OfficeTargetDraft,
  type TargetDraft,
  type MonthTargetDraft,
  type TrafficLightDraft,
} from '../../lib/catalogDrafts';

const asText = (value: number | null): string => (value === null ? '' : String(value));

interface Drafts {
  site: SiteDraft;
  person: MembershipDraft;
  condition: ConditionDraft;
  unit: UnitDraft;
  officeTarget: OfficeTargetDraft;
  target: TargetDraft;
  monthTarget: MonthTargetDraft;
  trafficLight: TrafficLightDraft;
}

export function useSalesCatalog(initialView: string, initial?: MembershipDraft) {
  const editor = useCatalogDialog<Drafts>(initial ? { person: initial } : {});
  const actions = useCatalogActions(initialView, editor);
  const newSite = () => editor.edit('site', { name: '', order: 999, zone_ids: [], team_ids: [] });
  const editSite = (site: CatalogSite) =>
    editor.edit('site', {
      id: site.id,
      name: site.name,
      order: site.order,
      zone_ids: site.zone_ids,
      team_ids: site.team_ids,
    });

  const newEmptyPerson = (role: SalesRole, teamId: number, team: string) =>
    editor.edit('person', membershipSince('', role, teamId, team));
  const editPerson = (row: CatalogMembership) =>
    editor.edit('person', {
      id: row.id,
      team_id: row.team_id,
      equipo: row.equipo,
      role: row.role,
      person_id: row.person_id,
      name: row.name,
      last_name: row.last_name,
      channel: row.channel,
      supervisor_channel: row.supervisor_channel,
      odoo_user: row.odoo_user,
      channel_alias: row.channel_alias,
      supervisor_alias: row.supervisor_alias,
      user_alias: row.user_alias,
      site_ids: row.site_ids,
      manager_id: row.manager_id,
      unit_ids: row.unit_ids,
    });

  const editCondition = (row: CatalogRoleCondition) =>
    editor.edit('condition', {
      team_id: row.team_id,
      equipo: row.equipo,
      role: row.role,
      role_label: row.role_label,
      pieces: row.pieces,
      params: structuredClone(row.params),
      policy: row.policy,
    });

  const newUnit = () => editor.edit('unit', { name: '', zone_ids: [], team_ids: [] });
  const editUnit = (row: CatalogBusinessUnit) =>
    editor.edit('unit', {
      id: row.id,
      name: row.name,
      zone_ids: row.zone_ids,
      team_ids: row.team_ids,
    });

  const newOfficeTarget = (personId: number | null = null) =>
    editor.edit('officeTarget', { person_id: personId, since: '', ventas: '', note: '' });
  const editOfficeTarget = (row: CatalogOfficeTarget) =>
    editor.edit('officeTarget', {
      id: row.id,
      person_id: row.person_id,
      role_label: row.person || 'General (todas las coordinadoras)',
      since: row.since,
      ventas: String(row.ventas),
      note: row.note,
    });

  const newTarget = (level: CatalogTargetLevel) =>
    editor.edit('target', {
      level,
      entity_id: null,
      sucursal: '',
      since: '',
      growth_count: '',
      growth_pct: '',
      churn_pct: '',
      note: '',
    });
  const editTarget = (row: CatalogTarget) =>
    editor.edit('target', {
      id: row.id,
      level: row.level,
      entity_id: row.entity_id,
      sucursal: row.sucursal,
      role_label: row.entity,
      since: row.since,
      growth_count: asText(row.growth_count ?? null),
      growth_pct: asText(row.growth_pct),
      churn_pct: asText(row.churn_pct),
      note: row.note,
      isBase: row.level === 'general',
    });

  const newMonthTarget = (period = '') =>
    editor.edit('monthTarget', { period, growth_pct: '', churn_pct: '', note: '' });
  const editMonthTarget = (row: CatalogMonthTarget) =>
    editor.edit('monthTarget', {
      id: row.id,
      period: row.period,
      growth_pct: asText(row.growth_pct),
      churn_pct: asText(row.churn_pct),
      note: row.note,
    });

  const editTrafficLight = (trafficLight: TargetsTrafficLight) =>
    editor.edit('trafficLight', { ...trafficLight });

  return {
    ...actions,
    siteDraft: editor.drafts.site,
    setSiteDraft: (draft: SiteDraft) => editor.edit('site', draft),
    personDraft: editor.drafts.person,
    setPersonDraft: (draft: MembershipDraft) => editor.edit('person', draft),
    conditionDraft: editor.drafts.condition,
    setConditionDraft: (draft: ConditionDraft) => editor.edit('condition', draft),
    unitDraft: editor.drafts.unit,
    setUnitDraft: (draft: UnitDraft) => editor.edit('unit', draft),
    officeTargetDraft: editor.drafts.officeTarget,
    setOfficeTargetDraft: (draft: OfficeTargetDraft) => editor.edit('officeTarget', draft),
    targetDraft: editor.drafts.target,
    setTargetDraft: (draft: TargetDraft) => editor.edit('target', draft),
    monthTargetDraft: editor.drafts.monthTarget,
    setMonthTargetDraft: (draft: MonthTargetDraft) => editor.edit('monthTarget', draft),
    trafficLightDraft: editor.drafts.trafficLight,
    setTrafficLightDraft: (draft: TrafficLightDraft) => editor.edit('trafficLight', draft),
    newSite,
    editSite,
    newEmptyPerson,
    editPerson,
    editCondition,
    newUnit,
    editUnit,
    newOfficeTarget,
    editOfficeTarget,
    newTarget,
    editTarget,
    newMonthTarget,
    editMonthTarget,
    editTrafficLight,
  };
}
