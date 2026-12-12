'use server'
import { revalidatePath } from 'next/cache'
import { canEditTerrain } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { TERRAIN_NUMERIC_KEYS, type TerrainConfig } from '@/types/map'

// Rangos razonables (en metros) para evitar valores absurdos
const LIMITS: Record<(typeof TERRAIN_NUMERIC_KEYS)[number], [number, number]> = {
    width_m: [10, 500], length_m: [10, 500],
    fence_margin_side_m: [0, 20], fence_margin_top_m: [0, 20],
    door_gap_m: [0, 20], door_width_m: [0.5, 20],
    bed_width_m: [0.3, 5], bed_length_m: [1, 200],
    top_bed_thickness_m: [0.3, 5], path_width_m: [0.1, 5], top_gap_m: [0, 10],
    u_bed_width_m: [0.3, 5], u_path_width_m: [0.1, 5],
}

export type SaveState = { ok?: boolean; error?: string }

export async function saveTerrain(values: Partial<TerrainConfig>): Promise<SaveState> {
    if (!(await canEditTerrain())) return { error: 'No tenés permiso para editar el terreno' }

    const patch: Record<string, number | string> = {}
    for (const k of TERRAIN_NUMERIC_KEYS) {
        const v = Number(values[k])
        const [min, max] = LIMITS[k]
        if (!Number.isFinite(v) || v < min || v > max) {
            return { error: `Valor fuera de rango en ${k} (${min} a ${max})` }
        }
        patch[k] = v
    }
    if (typeof values.bed_color === 'string' && /^#[0-9a-f]{6}$/i.test(values.bed_color)) patch.bed_color = values.bed_color
    if (typeof values.fence_color === 'string' && /^#[0-9a-f]{6}$/i.test(values.fence_color)) patch.fence_color = values.fence_color

    const supabase = await createClient()
    const { data, error } = await supabase.from('terrain_config').update(patch).eq('id', 1).select('id')
    if (error) return { error: error.message }
    if (!data?.length) return { error: 'La base rechazó el cambio (permisos)' }

    revalidatePath('/mapa')
    return { ok: true }
}