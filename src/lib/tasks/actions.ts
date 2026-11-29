'use server'
import { revalidatePath } from 'next/cache'
import { getCurrentProfile, taskAccess } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import type { TaskStatus } from '@/types/tasks'
import { bedLimits, computeLayout } from '@/lib/map/layout'
import { getTerrainConfig } from '@/lib/map/queries'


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


const round3 = (n: number) => Math.round(n * 1000) / 1000

/** Crea el pin de la tarea, o lo mueve si ya tiene uno. */
export async function saveTaskPin(
    taskId: string, bedCode: string, lateral: number, along: number
): Promise<TaskResult> {
    if (!(await taskAccess()).manage) return { error: NO_PERM }
    if (!Number.isFinite(lateral) || !Number.isFinite(along)) return { error: 'Posición inválida' }

    const layout = computeLayout(await getTerrainConfig())
    const bed = layout.beds.find((b) => b.code === bedCode)
    if (!bed) return { error: 'Cantero inexistente' }
    const lim = bedLimits(bed)
    if (Math.abs(lateral) > lim.maxLateral + 1e-6 || along < 0 || along > lim.maxAlong + 1e-6) {
        return { error: 'La posición queda fuera del cantero' }
    }

    const supabase = await createClient()
    const { data: task, error: e1 } = await supabase
        .from('tasks').select('id, pin_id, status').eq('id', taskId).single()
    if (e1 || !task) return { error: 'No se encontró la tarea' }
    if (task.status === 'completed') return { error: 'Una tarea terminada no lleva pin' }

    const { data: bedRow } = await supabase.from('beds').select('id').eq('code', bedCode).single()
    if (!bedRow) return { error: 'No se encontró el cantero en la base' }

    const pos = { bed_id: bedRow.id, lateral_m: round3(lateral), along_m: round3(along) }

    if (task.pin_id) {
        const { data, error } = await supabase.from('map_pins').update(pos).eq('id', task.pin_id).select('id')
        if (error) return { error: error.message }
        if (!data?.length) return { error: 'La base rechazó el cambio (permisos)' }
    } else {
        const me = await getCurrentProfile()
        const { data: pin, error } = await supabase
            .from('map_pins').insert({ ...pos, created_by: me?.id }).select('id').single()
        if (error || !pin) return { error: error?.message ?? 'No se pudo crear el pin' }
        const { error: e2 } = await supabase.from('tasks').update({ pin_id: pin.id }).eq('id', taskId)
        if (e2) {
            await supabase.from('map_pins').delete().eq('id', pin.id) // no dejar pines huérfanos
            return { error: e2.message }
        }
    }
    refresh()
    return { ok: true }
}

export async function removeTaskPin(taskId: string): Promise<TaskResult> {
    if (!(await taskAccess()).manage) return { error: NO_PERM }
    const supabase = await createClient()
    const { data: task } = await supabase.from('tasks').select('pin_id').eq('id', taskId).single()
    if (!task?.pin_id) return { ok: true }
    // La tarea queda sin referencia sola (on delete set null)
    const { error } = await supabase.from('map_pins').delete().eq('id', task.pin_id)
    if (error) return { error: error.message }
    refresh()
    return { ok: true }
}