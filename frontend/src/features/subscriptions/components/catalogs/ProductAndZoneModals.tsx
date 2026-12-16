import type { ComponentProps } from 'react';
import { BookMarked, Network } from 'lucide-react';

import { Modal } from '@/shared/ui';

import type { PlanDraft, ZoneDraft } from '../../lib/catalogDrafts';
import type { useCatalogActions } from '../../hooks/catalogs/useCatalogActions';
import { send } from './CatalogCommon';
import { PlanForm } from './ProductForms';
import { ZoneForm } from './StructureForms';

interface Editor<T> {
  draft?: T;
  setDraft: (draft: T) => void;
  actions: Pick<ReturnType<typeof useCatalogActions>, 'closeForms' | 'saving' | 'save'>;
}

type PlanProps = Editor<PlanDraft> &
  Pick<ComponentProps<typeof PlanForm>, 'technologies' | 'personTypes' | 'regulators'>;
type ZoneProps = Editor<ZoneDraft> &
  Pick<ComponentProps<typeof ZoneForm>, 'sites' | 'states' | 'coordinators' | 'technologies'>;

export function PlanModal({ draft, setDraft, actions, ...options }: PlanProps) {
  return (
    <Modal
      isOpen={Boolean(draft)}
      onClose={actions.closeForms}
      title={draft?.id ? 'Editar plan del catálogo' : 'Nuevo plan del catálogo'}
      subtitle="Clasificación del producto para los análisis y el reporte ETA"
      icon={<BookMarked className="h-5 w-5 text-purple-400" />}
      theme="purple"
    >
      {draft && (
        <PlanForm
          {...options}
          value={draft}
          saving={actions.saving}
          onChange={(patch) => setDraft({ ...draft, ...patch })}
          onSubmit={(event) => send(event, () => actions.save('planes', { ...draft }))}
          onClose={actions.closeForms}
        />
      )}
    </Modal>
  );
}

export function ZoneModal({ draft, setDraft, actions, ...options }: ZoneProps) {
  return (
    <Modal
      isOpen={Boolean(draft)}
      onClose={actions.closeForms}
      title={draft?.id ? 'Editar zona' : 'Nueva zona'}
      subtitle="Nodo de red agrupado por site, estado y unidad de negocio"
      icon={<Network className="h-5 w-5 text-sky-400" />}
      theme="blue"
    >
      {draft && (
        <ZoneForm
          {...options}
          value={draft}
          saving={actions.saving}
          onChange={(patch) => setDraft({ ...draft, ...patch })}
          onSubmit={(event) => send(event, () => actions.save('zonas', { ...draft }))}
          onClose={actions.closeForms}
        />
      )}
    </Modal>
  );
}
