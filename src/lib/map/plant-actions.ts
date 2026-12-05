'use server'
import { revalidatePath } from 'next/cache'
import { canManageMap, getCurrentProfile } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { getTerrainConfig } from '@/lib/map/queries'
import { bedLabel, bedLimits, computeLayout } from '@/lib/map/layout'
import type { PlantInput } from '@/types/map'

export type ActionResult = { ok?: boolean; error?: string; id?: string }

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const NO_PERM = 'No tenés permiso para gestionar el mapa'
const round3 = (n: number) => Math.round(n * 1000) / 1000

export async function savePlant(input: PlantInput): Promise<ActionResult> {
    if (!(await canManageMap())) return { error: NO_PERM }
    const me = await getCurrentProfile()

    if (!UUID_RE.test(input.species_id)) return { error: 'Elegí una especie' }
    const notes = input.notes.trim()
    if (notes.length > 500) return { error: 'La nota es demasiado larga (máx. 500)' }

    let planted: string | null = null
    if (input.planted_at) {
        if (!DATE_RE.test(input.planted_at)) return { error: 'Fecha inválida' }
        planted = input.planted_at
    }

    // La posición debe caer dentro del cantero (se valida con las medidas guardadas)
    const lat = Number(input.lateral_m)
    const along = Number(input.along_m)
    if (!Number.isFinite(lat) || !Number.isFinite(along)) return { error: 'Posición inválida' }
    const layout = computeLayout(await getTerrainConfig())
    const bed = layout.beds.find((b) => b.code === input.bed_code)
    if (!bed) return { error: 'Cantero inexistente' }
    const lim = bedLimits(bed)
    if (Math.abs(lat) > lim.maxLateral + 1e-6 || along < 0 || along > lim.maxAlong + 1e-6) {
        return { error: `La posición queda fuera del ${bedLabel(bed.code).toLowerCase()}` }
    }

    const supabase = await createClient()
    const { data: bedRow, error: bedErr } = await supabase
        .from('beds').select('id').eq('code', input.bed_code).single()
    if (bedErr || !bedRow) return { error: 'No se encontró el cantero en la base' }

    const row = {
        bed_id: bedRow.id,
        species_id: input.species_id,
        planted_at: planted,
        notes: notes || null,
        lateral_m: round3(lat),
        along_m: round3(along),
    }

    if (input.id) {
        const { data, error } = await supabase.from('plants').update(row).eq('id', input.id).select('id')
        if (error) return { error: error.message }
        if (!data?.length) return { error: 'La base rechazó el cambio (permisos)' }
        revalidatePath('/mapa')
        return { ok: true, id: input.id }
    }

    const { data, error } = await supabase
        .from('plants').insert({ ...row, created_by: me?.id }).select('id').single()
    if (error || !data) return { error: error?.message ?? 'No se pudo guardar' }
    revalidatePath('/mapa')
    return { ok: true, id: data.id }
}

/** Replantar: la planta sigue en su lugar con una fecha de plantado nueva. */
export async function replantPlant(id: string, dateISO: string): Promise<ActionResult> {
    if (!(await canManageMap())) return { error: NO_PERM }
    if (!DATE_RE.test(dateISO)) return { error: 'Fecha inválida' }
    const supabase = await createClient()
    const { data, error } = await supabase.from('plants').update({ planted_at: dateISO }).eq('id', id).select('id')
    if (error) return { error: error.message }
    if (!data?.length) return { error: 'La base rechazó el cambio (permisos)' }
    revalidatePath('/mapa')
    return { ok: true }
}

export async function deletePlant(id: string): Promise<ActionResult> {
    if (!(await canManageMap())) return { error: NO_PERM }
    const supabase = await createClient()
    const { data, error } = await supabase.from('plants').delete().eq('id', id).select('id')
    if (error) return { error: error.message }
    if (!data?.length) return { error: 'La base rechazó el cambio (permisos)' }
    revalidatePath('/mapa')
    return { ok: true }
}

export async function saveCategory(input: { id?: string; name: string }): Promise<ActionResult> {
    if (!(await canManageMap())) return { error: NO_PERM }
    const name = input.name.trim()
    if (!name || name.length > 60) return { error: 'El nombre es obligatorio (máx. 60 caracteres)' }

    const supabase = await createClient()
    const res = input.id
        ? await supabase.from('plant_categories').update({ name }).eq('id', input.id).select('id')
        : await supabase.from('plant_categories').insert({ name, sort_order: 100 }).select('id')

    if (res.error) {
        return { error: res.error.code === '23505' ? 'Ya existe una categoría con ese nombre' : res.error.message }
    }
    if (!res.data?.length) return { error: 'La base rechazó el cambio (permisos)' }
    revalidatePath('/mapa')
    return { ok: true }
}

export async function deleteCategory(id: string): Promise<ActionResult> {
    if (!(await canManageMap())) return { error: NO_PERM }
    const supabase = await createClient()
    const { data, error } = await supabase.from('plant_categories').delete().eq('id', id).select('id')
    if (error) return { error: error.message }
    if (!data?.length) return { error: 'La base rechazó el cambio (permisos)' }
    revalidatePath('/mapa')
    return { ok: true }
}
