export type AppRole = 'visitor' | 'user' | 'admin'

export const PERMISSION_KEYS = [
    'can_edit_terrain',
    'can_manage_map',
    'can_execute_tasks',
    'can_manage_tasks',
    'can_delete_comments',
] as const
export type PermissionKey = (typeof PERMISSION_KEYS)[number]
export type Permissions = Record<PermissionKey, boolean>

export const PERMISSION_META: Record<PermissionKey, { label: string; description: string }> = {
    can_edit_terrain: { label: 'Terreno', description: 'Editar terreno, cerco y canteros' },
    can_manage_map: { label: 'Mapa', description: 'Agregar/editar/eliminar plantas, lotes y categorías' },
    can_execute_tasks: { label: 'Ejecutar tareas', description: 'Ver tareas/pines y enviarlas a revisión' },
    can_manage_tasks: { label: 'Gestionar tareas', description: 'Crear, editar, mover y priorizar tareas y etiquetas; aprobar completadas' },
    can_delete_comments: { label: 'Moderar', description: 'Borrar comentarios de visitantes' },
}

export interface Profile extends Permissions {
    id: string
    email: string
    full_name: string | null
    avatar_url: string | null
    role: AppRole
    created_at: string
    updated_at: string
}

export interface AuthorizedEmail extends Permissions {
    email: string
    role: AppRole
    note: string | null
    created_at: string
}