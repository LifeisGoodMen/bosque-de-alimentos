import { cache } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { Profile } from '@/types'
import type { TaskAccess } from '@/types/tasks'

export const getCurrentProfile = cache(async (): Promise<Profile | null> => {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return null
    const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single()
    return (data as Profile) ?? null
})

export async function requireAdmin(): Promise<Profile> {
    const profile = await getCurrentProfile()
    if (!profile) redirect('/login?next=/admin/users')
    if (profile.role !== 'admin') redirect('/')
    return profile
}

/** Admin, o usuario con el permiso de gestionar usuarios (gerente). */
export function hasUserManagement(p: Profile | null): boolean {
    return !!p && (p.role === 'admin' || (p.role === 'user' && p.can_manage_users))
}

export async function canManageUsers(): Promise<boolean> {
    return hasUserManagement(await getCurrentProfile())
}

export async function requireUserManager(): Promise<Profile> {
    const profile = await getCurrentProfile()
    if (!profile) redirect('/login?next=/admin/users')
    if (!hasUserManagement(profile)) redirect('/')
    return profile
}

export async function canManageNews(): Promise<boolean> {
    const p = await getCurrentProfile()
    return !!p && (p.role === 'admin' || (p.role === 'user' && p.can_manage_news))
}

export async function canEditTerrain(): Promise<boolean> {
    const p = await getCurrentProfile()
    return !!p && (p.role === 'admin' || (p.role === 'user' && p.can_edit_terrain))
}

export async function canManageMap(): Promise<boolean> {
    const p = await getCurrentProfile()
    return !!p && (p.role === 'admin' || (p.role === 'user' && p.can_manage_map))
}

export async function taskAccess(): Promise<TaskAccess> {
    const p = await getCurrentProfile()
    const none = { view: false, execute: false, manage: false }
    if (!p || p.role === 'visitor') return none
    const isAdmin = p.role === 'admin'
    const manage = isAdmin || p.can_manage_tasks
    const execute = manage || p.can_execute_tasks
    return { view: execute, execute, manage }
}