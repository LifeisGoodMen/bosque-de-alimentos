export type AppRole = 'visitor' | 'user' | 'admin'

export const PERMISSION_KEYS = [
    'can_edit_terrain',
    'can_manage_map',
    'can_execute_tasks',
    'can_manage_tasks',
    'can_manage_news',
    'can_moderate_comments',
    'can_manage_users',
] as const
export type PermissionKey = (typeof PERMISSION_KEYS)[number]
export type Permissions = Record<PermissionKey, boolean>

// Un permiso por sección, sin mezclas. Nombres claros para el panel de administración.
export const PERMISSION_META: Record<PermissionKey, { label: string; description: string }> = {
    can_edit_terrain: { label: 'Editar terreno', description: 'Cambiar medidas, cerco y colores del terreno' },
    can_manage_map: { label: 'Gestionar plantas y lotes', description: 'Agregar, editar y eliminar plantas, lotes y categorías' },
    can_execute_tasks: { label: 'Ejecutar tareas', description: 'Ver tareas y pines, empezarlas y marcarlas como completadas (quedan en revisión)' },
    can_manage_tasks: { label: 'Gestionar tareas', description: 'Crear, editar, eliminar y aprobar tareas; mover pines' },
    can_manage_news: { label: 'Gestionar noticias', description: 'Publicar y eliminar noticias, responder y moderar sus consultas' },
    can_moderate_comments: { label: 'Moderar comentarios', description: 'Eliminar comentarios del muro “Nuestros visitantes dicen”' },
    can_manage_users: { label: 'Gestionar usuarios (gerente)', description: 'Invitar y dar permisos a otros usuarios. No puede crear administradores' },
}

// Cómo se agrupan en pantalla
export const PERMISSION_GROUPS: { title: string; icon: string; keys: PermissionKey[] }[] = [
    { title: 'Mapa', icon: '🗺️', keys: ['can_edit_terrain', 'can_manage_map'] },
    { title: 'Tareas', icon: '📋', keys: ['can_execute_tasks', 'can_manage_tasks'] },
    { title: 'Noticias', icon: '📰', keys: ['can_manage_news'] },
    { title: 'Comentarios', icon: '💬', keys: ['can_moderate_comments'] },
    { title: 'Usuarios', icon: '👥', keys: ['can_manage_users'] },
]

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