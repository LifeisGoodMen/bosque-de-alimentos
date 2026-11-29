import { createClient } from '@/lib/supabase/server'
import { TERRAIN_NUMERIC_KEYS, type Batch, type Plant, type PlantCategory, type TerrainConfig } from '@/types/map'

export async function getTerrainConfig(): Promise<TerrainConfig> {
    const supabase = await createClient()
    const { data, error } = await supabase.from('terrain_config').select('*').eq('id', 1).single()
    if (error || !data) throw new Error(error?.message ?? 'No se encontró terrain_config')
    const cfg = { ...data } as Record<string, unknown>
    for (const k of TERRAIN_NUMERIC_KEYS) cfg[k] = Number(cfg[k])
    return cfg as unknown as TerrainConfig
}

export async function getCategories(): Promise<PlantCategory[]> {
    const supabase = await createClient()
    const { data, error } = await supabase
        .from('plant_categories').select('*').order('sort_order').order('name')
    if (error) throw new Error(error.message)
    return (data ?? []) as PlantCategory[]
}

type PlantRow = Omit<Plant, 'bed_code'> & { beds: { code: string } | null }

export async function getPlants(): Promise<Plant[]> {
    const supabase = await createClient()
    const { data, error } = await supabase.from('plants').select('*, beds(code)').order('created_at')
    if (error) throw new Error(error.message)
    return ((data ?? []) as unknown as PlantRow[]).map((r) => ({
        id: r.id,
        bed_code: r.beds?.code ?? '',
        category_id: r.category_id,
        common_name: r.common_name,
        scientific_name: r.scientific_name,
        planted_at: r.planted_at,
        tags: r.tags ?? [],
        notes: r.notes,
        lateral_m: Number(r.lateral_m),
        along_m: Number(r.along_m),
    }))
}


type BatchRow = Omit<Batch, 'bed_code'> & { beds: { code: string } | null }

export async function getBatches(): Promise<Batch[]> {
    const supabase = await createClient()
    const { data, error } = await supabase.from('plant_batches').select('*, beds(code)').order('created_at')
    if (error) throw new Error(error.message)
    return ((data ?? []) as unknown as BatchRow[]).map((r) => ({
        id: r.id,
        bed_code: r.beds?.code ?? '',
        category_id: r.category_id,
        name: r.name,
        scientific_name: r.scientific_name,
        planted_at: r.planted_at,
        tags: r.tags ?? [],
        notes: r.notes,
        lines: Number(r.lines),
        quantity: Number(r.quantity),
        spacing_m: Number(r.spacing_m),
        line_gap_m: Number(r.line_gap_m),
        lateral_m: Number(r.lateral_m),
        along_start_m: Number(r.along_start_m),
        removed_slots: r.removed_slots ?? [],
    }))
}