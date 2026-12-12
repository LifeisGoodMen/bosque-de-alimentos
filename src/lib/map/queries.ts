import { createClient } from '@/lib/supabase/server'
import {
    TERRAIN_NUMERIC_KEYS, type Batch, type Plant, type PlantCategory, type Species, type TerrainConfig,
} from '@/types/map'

// Valores de reserva: si la base todavía no tiene las columnas de la U, el mapa no se rompe
const TERRAIN_FALLBACK: Partial<Record<(typeof TERRAIN_NUMERIC_KEYS)[number], number>> = {
    u_bed_width_m: 1.8,
    u_path_width_m: 1.2,
}

export async function getTerrainConfig(): Promise<TerrainConfig> {
    const supabase = await createClient()
    const { data, error } = await supabase.from('terrain_config').select('*').eq('id', 1).single()
    if (error || !data) throw new Error(error?.message ?? 'No se encontró terrain_config')
    const cfg = { ...data } as Record<string, unknown>
    for (const k of TERRAIN_NUMERIC_KEYS) {
        const n = Number(cfg[k])
        cfg[k] = Number.isFinite(n) ? n : (TERRAIN_FALLBACK[k] ?? 0)
    }
    return cfg as unknown as TerrainConfig
}

export async function getCategories(): Promise<PlantCategory[]> {
    const supabase = await createClient()
    const { data, error } = await supabase
        .from('plant_categories').select('id, name, sort_order').order('sort_order').order('name')
    if (error) throw new Error(error.message)
    return (data ?? []) as PlantCategory[]
}

export async function getSpecies(): Promise<Species[]> {
    const supabase = await createClient()
    const { data, error } = await supabase
        .from('species').select('id, name, scientific_name, category_id, color, tags, notes').order('name')
    if (error) throw new Error(error.message)
    return ((data ?? []) as Species[]).map((s) => ({ ...s, tags: s.tags ?? [] }))
}

type PlantRow = Omit<Plant, 'bed_code'> & { beds: { code: string } | null }

export async function getPlants(): Promise<Plant[]> {
    const supabase = await createClient()
    const { data, error } = await supabase.from('plants').select('*, beds(code)').order('created_at')
    if (error) throw new Error(error.message)
    return ((data ?? []) as unknown as PlantRow[]).map((r) => ({
        id: r.id,
        bed_code: r.beds?.code ?? '',
        species_id: r.species_id,
        planted_at: r.planted_at,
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
        species_id: r.species_id,
        planted_at: r.planted_at,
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