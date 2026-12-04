/** Los formularios de alta que abre Notificaciones: nombre ignorado, plan, zona y persona de ventas. */

import { Briefcase, EyeOff } from 'lucide-react';

import { Modal } from '@/shared/ui';
import type { CatalogsNotificationsProps } from '@/features/subscriptions/types';
import { PlanModal, ZoneModal } from './ProductAndZoneModals';
import { send } from './CatalogCommon';
import type { useNotificationsCatalog } from '../../hooks/catalogs/useNotificationsCatalog';
import { MembershipForm } from './SalesForms';
import { IgnoredForm } from './StructureForms';

export function NotificationFormModals({
  c,
  areas,
  options,
}: {
  c: ReturnType<typeof useNotificationsCatalog>;
  areas: CatalogsNotificationsProps['areas'];
  options: CatalogsNotificationsProps['options'];
}) {
  return (
    <>
      <Modal
        isOpen={Boolean(c.ignoredDraft)}
        onClose={c.closeForms}
        title="Nombre ignorado"
        subtitle="Un nombre de los datos que no se registrará y no debe aparecer como pendiente"
        icon={<EyeOff className="h-5 w-5 text-slate-300" />}
        theme="slate"
        size="md"
      >
        {c.ignoredDraft && (
          <IgnoredForm
            value={c.ignoredDraft}
            areas={areas}
            saving={c.saving}
            onChange={(patch) => c.setIgnoredDraft({ ...c.ignoredDraft!, ...patch })}
            onSubmit={(e) => send(e, () => c.save('ignorados', { ...c.ignoredDraft }))}
            onClose={c.closeForms}
          />
        )}
      </Modal>

      <PlanModal
        draft={c.planDraft}
        setDraft={c.setPlanDraft}
        actions={c}
        technologies={options.technologies}
        personTypes={options.personTypes}
        regulators={options.regulators}
      />

      <ZoneModal
        draft={c.zoneDraft}
        setDraft={c.setZoneDraft}
        actions={c}
        sites={options.sites}
        states={options.states}
        coordinators={options.coordinators}
        technologies={options.technologies}
      />

      <Modal
        isOpen={Boolean(c.personDraft)}
        onClose={c.closeForms}
        title="Registrar persona de ventas"
        subtitle="Cómo aparece en las suscripciones: es contra esto que Comisiones reparte cada venta"
        icon={<Briefcase className="h-5 w-5 text-emerald-400" />}
        theme="green"
      >
        {c.personDraft &&
          (() => {
            const team = options.teams.find((e) => e.slug === c.personDraft!.equipo);
            const role = team?.roles.find((r) => r.role === c.personDraft!.role);
            return team && role ? (
              <MembershipForm
                value={c.personDraft}
                teams={options.teams}
                team={team}
                role={role}
                people={options.people}
                memberships={options.memberships}
                sites={options.sites}
                units={options.coordinators}
                saving={c.saving}
                onChange={(patch) => c.setPersonDraft({ ...c.personDraft!, ...patch })}
                onSubmit={(e) => send(e, () => c.save('membresias', { ...c.personDraft }))}
                onClose={c.closeForms}
              />
            ) : null;
          })()}
      </Modal>
    </>
  );
}
