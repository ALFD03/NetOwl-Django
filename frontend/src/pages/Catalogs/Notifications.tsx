import { useLocation } from 'react-router-dom';

import { NotificationsView } from '@/features/subscriptions/components/catalogs/NotificationsView';
import type { CatalogArea, CatalogsNotificationsProps } from '@/features/subscriptions/types';

const sections: Record<string, { area: CatalogArea; label: string }> = {
  productos: { area: 'productos', label: 'Productos' },
  zonas: { area: 'estructura', label: 'Zonas' },
  personas: { area: 'ventas', label: 'Personas' },
};

export default function CatalogsNotifications(props: CatalogsNotificationsProps) {
  const { pathname } = useLocation();
  const section = pathname.split('/').filter(Boolean).at(-1) ?? '';
  const { area, label } = sections[section];

  return (
    <NotificationsView
      key={section}
      section={section}
      sectionLabel={label}
      {...props}
      pending={{
        productos: area === 'productos' ? props.pending.productos : null,
        estructura: area === 'estructura' ? props.pending.estructura : null,
        ventas: area === 'ventas' ? props.pending.ventas : null,
      }}
      ignored={props.ignored.filter((row) => row.area === area)}
      areas={props.areas.filter((option) => option.value === area)}
    />
  );
}
