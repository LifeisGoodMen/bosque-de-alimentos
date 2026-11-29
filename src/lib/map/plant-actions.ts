'use server'
import { revalidatePath } from 'next/cache'
import { canManageMap, getCurrentProfile } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { getTerrainConfig } from '@/lib/map/queries'
import { bedLabel, bedLimits, computeLayout } from '@/lib/map/layout'
import type { PlantInput } from '@/types/map'

export type ActionResult = { ok?: boolean; error?: string; id?: string }

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const HEX_RE = /^#[0-9a-f]{6}$/i
const NO_PERM = 'No tenés permiso para gestionar el mapa'
const round3 = (n: number) => Math.round(n * 1000) / 1000

export async function savePlant(input: PlantInput): Promise<ActionResult> {
    if (!(await canManageMap())) return { error: NO_PERM }
    const me = await getCurrentProfile()

    const common = input.common_name.trim()
    if (!common || common.length > 120) return { error: 'El nombre común es obligatorio (máx. 120 caracteres)' }
    const sci = input.scientific_name.trim()
    if (sci.length > 120) return { error: 'El nombre científico es demasiado largo' }
    const notes = input.notes.trim()
    if (notes.length > 2000) return { error: 'Las notas son demasiado largas (máx. 2000)' }

    let planted: string | null = null
    if (input.planted_at) {
        if (!DATE_RE.test(input.planted_at)) return { error: 'Fecha inválida' }
        planted = input.planted_at
    }

    const tags = [...new Set(input.tags.map((t) => t.trim()).filter(Boolean))]
    if (tags.length > 10 || tags.some((t) => t.length > 30)) {
        return { error: 'Hasta 10 etiquetas de 30 caracteres como máximo' }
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
        category_id: input.category_id || null,
        common_name: common,
        scientific_name: sci || null,
        planted_at: planted,
        tags,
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

export async function deletePlant(id: string): Promise<ActionResult> {
    if (!(await canManageMap())) return { error: NO_PERM }
    const supabase = await createClient()
    const { data, error } = await supabase.from('plants').delete().eq('id', id).select('id')
    if (error) return { error: error.message }
    if (!data?.length) return { error: 'La base rechazó el cambio (permisos)' }
    revalidatePath('/mapa')
    return { ok: true }
}

export async function saveCategory(input: { id?: string; name: string; color: string }): Promise<ActionResult> {
    if (!(await canManageMap())) return { error: NO_PERM }
    const name = input.name.trim()
    if (!name || name.length > 60) return { error: 'El nombre es obligatorio (máx. 60 caracteres)' }
    if (!HEX_RE.test(input.color)) return { error: 'Color inválido' }

    const supabase = await createClient()
    const res = input.id
        ? await supabase.from('plant_categories').update({ name, color: input.color }).eq('id', input.id).select('id')
        : await supabase.from('plant_categories').insert({ name, color: input.color, sort_order: 100 }).select('id')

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