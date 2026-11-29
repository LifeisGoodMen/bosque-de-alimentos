'use server'
import { revalidatePath } from 'next/cache'
import { requireAdmin } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { PERMISSION_KEYS, type AppRole, type PermissionKey } from '@/types'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const refresh = () => revalidatePath('/admin/users')

export async function setPermission(profileId: string, key: PermissionKey, value: boolean) {
    await requireAdmin()
    if (!PERMISSION_KEYS.includes(key)) throw new Error('Permiso inválido')
    const supabase = await createClient()
    const { error } = await supabase.from('profiles').update({ [key]: value }).eq('id', profileId)
    if (error) throw new Error(error.message)
    refresh()
}

export async function setRole(profileId: string, role: AppRole) {
    const me = await requireAdmin()
    if (profileId === me.id) throw new Error('No podés cambiar tu propio rol')
    if (!['visitor', 'user', 'admin'].includes(role)) throw new Error('Rol inválido')

    const patch =
        role === 'visitor'
            ? {
                role,
                can_edit_terrain: false, can_manage_map: false,
                can_execute_tasks: false, can_manage_tasks: false, can_delete_comments: false,
            }
            : { role }

    const supabase = await createClient()
    const { error } = await supabase.from('profiles').update(patch).eq('id', profileId)
    if (error) throw new Error(error.message)
    refresh()
}

export async function revokeAccess(profileId: string) {
    const me = await requireAdmin()
    if (profileId === me.id) throw new Error('No podés revocarte a vos mismo')
    const supabase = await createClient()
    const { error } = await supabase.from('profiles').update({
        role: 'visitor', can_edit_terrain: false, can_manage_map: false,
        can_execute_tasks: false, can_manage_tasks: false, can_delete_comments: false,
    }).eq('id', profileId)
    if (error) throw new Error(error.message)
    refresh()
}

export type InviteState = { ok?: boolean; error?: string }

export async function inviteEmail(_prev: InviteState, formData: FormData): Promise<InviteState> {
    const me = await requireAdmin()
    const email = String(formData.get('email') ?? '').trim().toLowerCase()
    const role = (formData.get('role') === 'admin' ? 'admin' : 'user') as AppRole
    if (!EMAIL_RE.test(email)) return { error: 'Email inválido' }

    const perms = Object.fromEntries(PERMISSION_KEYS.map((k) => [k, formData.get(k) === 'on']))
    const supabase = await createClient()
    const { error } = await supabase.from('authorized_emails').upsert({
        email, role, ...perms, invited_by: me.id, note: String(formData.get('note') ?? '') || null,
    })
    if (error) return { error: error.message }
    refresh()
    return { ok: true }
}

export async function removeInvite(email: string) {
    await requireAdmin()
    const supabase = await createClient()
    const { error } = await supabase.from('authorized_emails').delete().eq('email', email)
    if (error) throw new Error(error.message)
    refresh()
}