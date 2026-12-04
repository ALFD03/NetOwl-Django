import { useNavigate } from 'react-router-dom';

import { PERMISSIONS } from '@/shared/constants/permissions';
import { usePermissions } from '@/shared/hooks/usePermissions';
import { ActionBar, ToggleGroup } from '@/shared/ui';

const NOTIFICATIONS_PATH = '/catalogos/notificaciones/';

const sections = [
  { key: 'productos', label: 'Productos', permission: PERMISSIONS.MANAGE_OPERATIONAL_CATALOG },
  { key: 'zonas', label: 'Zonas', permission: PERMISSIONS.MANAGE_COMMERCIAL_CATALOG },
  { key: 'personas', label: 'Personas', permission: PERMISSIONS.MANAGE_SALES_CATALOG },
  { key: 'etapas', label: 'Etapas', permission: PERMISSIONS.MANAGE_PROJECT_CATALOG },
  { key: 'etiquetas', label: 'Etiquetas', permission: PERMISSIONS.MANAGE_PROJECT_CATALOG },
];

export function NotificationTabs({ active }: { active: string }) {
  const { can } = usePermissions();
  const navigate = useNavigate();

  return (
    <ActionBar>
      <ToggleGroup
        activeKey={active}
        options={sections.filter(({ permission }) => can(permission))}
        onChange={(key) => navigate(`${NOTIFICATIONS_PATH}${key}/`)}
      />
    </ActionBar>
  );
}
