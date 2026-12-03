/**
 * La tabla de cuentas: quién es, con qué rol, de dónde le vienen los permisos
 * y a qué módulos entra.
 */

import { Key, Search, Settings2, Shield, SlidersHorizontal, Trash2 } from 'lucide-react';

import { DataTable, EmptyState, IconButton, Panel, type Column } from '@/shared/ui';
import type { GroupData, UserData } from '@/features/config/types';
import {
  Avatar,
  ModulesWithAccess,
  TOTAL_PERMISSIONS,
  countPermissions,
  effectivePermissions,
} from './acceso';

interface Props {
  users: UserData[];
  groups: GroupData[];
  /**
   * Nulo cuando quien mira no tiene el permiso de esa acción: el botón no se
   * pinta. Tampoco en las filas que no son `editable` (su propia cuenta, o
   * una con más permisos que la suya); el servidor lo rechaza igual.
   */
  onEdit: ((user: UserData) => void) | null;
  onChangePassword: ((user: UserData) => void) | null;
  onDelete: ((user: UserData) => void) | null;
}

export function UsersTable({ users, groups, onEdit, onChangePassword, onDelete }: Props) {
  if (!users.length) {
    return (
      <EmptyState
        bordered
        icon={<Search />}
        title="Ninguna cuenta coincide"
        description="Prueba con otro nombre, rol o grupo."
      />
    );
  }

  const rows = users.map((user) => ({ user, granted: effectivePermissions(user, groups) }));
  const columns: Column<(typeof rows)[number]>[] = [
    {
      header: 'Usuario',
      sticky: true,
      sortValue: ({ user }) => user.username,
      accessor: ({ user }) => (
        <div className="flex items-center gap-3">
          <Avatar name={user.username} />
          <div>
            <p className="font-semibold text-white">{user.username}</p>
            {user.is_superuser && <small className="text-brand-light">Superusuario</small>}
          </div>
        </div>
      ),
    },
    {
      header: 'Rol',
      sortValue: ({ user }) => user.role_label,
      accessor: ({ user }) => user.role_label,
    },
    {
      header: 'Permisos',
      sortValue: ({ granted }) => countPermissions(granted),
      accessor: ({ user, granted }) => (
        <>
          {user.group_name ? (
            <span className="inline-flex items-center gap-1.5 text-sky-300">
              <Shield className="h-3.5 w-3.5" /> {user.group_name}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-amber-300">
              <SlidersHorizontal className="h-3.5 w-3.5" /> Individuales
            </span>
          )}
          <p className="text-slate-500">
            {countPermissions(granted)} de {TOTAL_PERMISSIONS}
          </p>
        </>
      ),
    },
    { header: 'Módulos', accessor: ({ granted }) => <ModulesWithAccess permissions={granted} /> },
    {
      header: 'Acciones',
      align: 'right',
      accessor: ({ user }) =>
        user.editable && (
          <div className="flex justify-end gap-1">
            {onEdit && (
              <IconButton
                icon={<Settings2 />}
                label={`Editar ${user.username}`}
                onClick={() => onEdit(user)}
              />
            )}
            {onChangePassword && (
              <IconButton
                icon={<Key />}
                label={`Cambiar la contraseña de ${user.username}`}
                onClick={() => onChangePassword(user)}
              />
            )}
            {onDelete && !user.is_superuser && (
              <IconButton
                icon={<Trash2 />}
                tone="danger"
                label={`Eliminar ${user.username}`}
                onClick={() => onDelete(user)}
              />
            )}
          </div>
        ),
    },
  ];
  return (
    <Panel>
      <DataTable columns={columns} data={rows} rowKey={({ user }) => user.id} />
    </Panel>
  );
}
