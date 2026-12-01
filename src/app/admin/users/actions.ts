'use server'
import { revalidatePath } from 'next/cache'
import { requireUserManager } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { PERMISSION_KEYS, type AppRole, type PermissionKey } from '@/types'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const refresh = () => revalidatePath('/admin/users')

// Todos los permisos apagados (para pasar a Visitante o revocar)
const NO_PERMISSIONS = Object.fromEntries(PERMISSION_KEYS.map((k) => [k, false])) as Record<PermissionKey, boolean>

// Las reglas del gerente también las hace cumplir la base de datos (triggers); acá solo damos mensajes claros.
export async function setPermission(profileId: string, key: PermissionKey, value: boolean) {
    const me = await requireUserManager()
    if (!PERMISSION_KEYS.includes(key)) throw new Error('Permiso inválido')
    if (key === 'can_manage_users' && me.role !== 'admin') {
        throw new Error('Solo un administrador puede dar el permiso de gestionar usuarios')
    }
    const supabase = await createClient()
    const { error } = await supabase.from('profiles').update({ [key]: value }).eq('id', profileId)
    if (error) throw new Error(error.message)
    refresh()
}

export async function setRole(profileId: string, role: AppRole) {
    const me = await requireUserManager()
    if (profileId === me.id) throw new Error('No podés cambiar tu propio rol')
    if (!['visitor', 'user', 'admin'].includes(role)) throw new Error('Rol inválido')
    if (role === 'admin' && me.role !== 'admin') throw new Error('Solo un administrador puede crear administradores')

    const patch = role === 'visitor' ? { role, ...NO_PERMISSIONS } : { role }

    const supabase = await createClient()
    const { error } = await supabase.from('profiles').update(patch).eq('id', profileId)
    if (error) throw new Error(error.message)
    refresh()
}

export async function revokeAccess(profileId: string) {
    const me = await requireUserManager()
    if (profileId === me.id) throw new Error('No podés revocarte a vos mismo')
    const supabase = await createClient()
    const { error } = await supabase.from('profiles').update({ role: 'visitor', ...NO_PERMISSIONS }).eq('id', profileId)
    if (error) throw new Error(error.message)
    refresh()
}

export type InviteState = { ok?: boolean; error?: string }

export async function inviteEmail(_prev: InviteState, formData: FormData): Promise<InviteState> {
    const me = await requireUserManager()
    const isAdmin = me.role === 'admin'
    const email = String(formData.get('email') ?? '').trim().toLowerCase()
    if (!EMAIL_RE.test(email)) return { error: 'Email inválido' }

    // Un gerente solo puede invitar usuarios comunes y no puede dar "Gestionar usuarios"
    const role = (isAdmin && formData.get('role') === 'admin' ? 'admin' : 'user') as AppRole
    const perms = Object.fromEntries(
        PERMISSION_KEYS.map((k) => [k, formData.get(k) === 'on' && (isAdmin || k !== 'can_manage_users')])
    )

    const supabase = await createClient()
    const { error } = await supabase.from('authorized_emails').upsert({
        email, role, ...perms, invited_by: me.id, note: String(formData.get('note') ?? '') || null,
    })
    if (error) return { error: error.message }
    refresh()
    return { ok: true }
}

export async function removeInvite(email: string) {
    await requireUserManager()
    const supabase = await createClient()
    const { error } = await supabase.from('authorized_emails').delete().eq('email', email)
    if (error) throw new Error(error.message)
    refresh()
}
