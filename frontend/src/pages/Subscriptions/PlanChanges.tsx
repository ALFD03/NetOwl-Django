/** `/subscriptions/plan-changes/`: cambios de plan y clientes EVPET. */

import { PlanChangesScreen } from '@/features/subscriptions/components/planChanges/PlanChangesScreen';
import type { PlanChangesResponse } from '@/features/subscriptions/types';

export default function PlanChanges(props: PlanChangesResponse) {
  return <PlanChangesScreen {...props} />;
}
