import { createClient } from '@/lib/supabase/server'
import type { Task, TaskStatus } from '@/types/tasks'

interface Row {
    id: string; title: string; description: string; tools: string | null
    start_date_min: string | null; end_date_max: string | null
    alert_days: number; is_priority: boolean; status: TaskStatus
    submitted_at: string | null; submitted_by: string | null; approved_at: string | null; created_at: string
    map_pins: { id: string; lateral_m: number; along_m: number; beds: { code: string } | null } | null
}

export async function getTasks(): Promise<Task[]> {
    const supabase = await createClient()
    const { data, error } = await supabase
        .from('tasks')
        .select('*, map_pins(id, lateral_m, along_m, beds(code))')
        .order('created_at', { ascending: false })
    if (error) throw new Error(error.message)

    return ((data ?? []) as unknown as Row[]).map((r) => ({
        id: r.id,
        title: r.title,
        description: r.description,
        tools: r.tools,
        start_date_min: r.start_date_min,
        end_date_max: r.end_date_max,
        alert_days: Number(r.alert_days),
        is_priority: r.is_priority,
        status: r.status,
        submitted_at: r.submitted_at,
        submitted_by: r.submitted_by,
        approved_at: r.approved_at,
        created_at: r.created_at,
        pin: r.map_pins && r.map_pins.beds
            ? {
                id: r.map_pins.id,
                bed_code: r.map_pins.beds.code,
                lateral_m: Number(r.map_pins.lateral_m),
                along_m: Number(r.map_pins.along_m),
            }
            : null,
    }))
}