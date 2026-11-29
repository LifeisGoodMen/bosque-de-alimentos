'use server'
import { revalidatePath } from 'next/cache'
import { getCurrentProfile, taskAccess } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import type { TaskStatus } from '@/types/tasks'


export type TaskResult = { ok?: boolean; error?: string }

export interface TaskInput {
    id?: string
    title: string
    description: string
    tools: string
    start_date_min: string | null
    end_date_max: string | null
    alert_days: number
    is_priority: boolean
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const NO_PERM = 'No tenés permiso para gestionar tareas'

const refresh = () => { revalidatePath('/tareas'); revalidatePath('/mapa') }

export async function saveTask(input: TaskInput): Promise<TaskResult> {
    if (!(await taskAccess()).manage) return { error: NO_PERM }

    const title = input.title.trim()
    if (!title || title.length > 140) return { error: 'El nombre es obligatorio (máx. 140 caracteres)' }
    const description = input.description.trim()
    if (!description) return { error: 'La descripción es obligatoria' }
    if (description.length > 3000) return { error: 'La descripción es demasiado larga (máx. 3000)' }
    const tools = input.tools.trim()
    if (tools.length > 300) return { error: 'Las herramientas son demasiado largas (máx. 300)' }

    const start = input.start_date_min || null
    const end = input.end_date_max || null
    if ((start && !DATE_RE.test(start)) || (end && !DATE_RE.test(end))) return { error: 'Fecha inválida' }
    if (start && end && start > end) return { error: 'La fecha de inicio no puede ser posterior a la de fin' }

    const alert = Number(input.alert_days)
    if (!Number.isInteger(alert) || alert < 0 || alert > 60) return { error: 'Los días de aviso deben estar entre 0 y 60' }

    const row = {
        title, description, tools: tools || null,
        start_date_min: start, end_date_max: end,
        alert_days: alert, is_priority: !!input.is_priority,
    }

    const supabase = await createClient()
    if (input.id) {
        const { data, error } = await supabase.from('tasks').update(row).eq('id', input.id).select('id')
        if (error) return { error: error.message }
        if (!data?.length) return { error: 'La base rechazó el cambio (permisos)' }
    } else {
        const me = await getCurrentProfile()
        const { error } = await supabase.from('tasks').insert({ ...row, created_by: me?.id })
        if (error) return { error: error.message }
    }
    refresh()
    return { ok: true }
}

export async function setPriority(id: string, value: boolean): Promise<TaskResult> {
    if (!(await taskAccess()).manage) return { error: NO_PERM }
    const supabase = await createClient()
    const { data, error } = await supabase.from('tasks').update({ is_priority: value }).eq('id', id).select('id')
    if (error) return { error: error.message }
    if (!data?.length) return { error: 'La base rechazó el cambio (permisos)' }
    refresh()
    return { ok: true }
}

export async function deleteTask(id: string): Promise<TaskResult> {
    if (!(await taskAccess()).manage) return { error: NO_PERM }
    const supabase = await createClient()
    const { data, error } = await supabase.from('tasks').delete().eq('id', id).select('id')
    if (error) return { error: error.message }
    if (!data?.length) return { error: 'La base rechazó el cambio (permisos)' }
    refresh()
    return { ok: true }
}


const STATUSES: TaskStatus[] = ['not_started', 'in_progress', 'in_review', 'completed']

export async function changeStatus(id: string, status: TaskStatus): Promise<TaskResult> {
    const access = await taskAccess()
    if (!access.execute) return { error: 'No tenés permiso para cambiar el estado' }
    if (!STATUSES.includes(status)) return { error: 'Estado inválido' }
    // Terminar directamente (o aprobar) solo lo hace un gestor; la base lo vuelve a exigir
    if (status === 'completed' && !access.manage) return { error: 'Solo un gestor puede aprobar tareas' }

    const supabase = await createClient()
    const { data, error } = await supabase.from('tasks').update({ status }).eq('id', id).select('id')
    if (error) return { error: error.message }
    if (!data?.length) return { error: 'La base rechazó el cambio (permisos)' }
    refresh()
    return { ok: true }
}