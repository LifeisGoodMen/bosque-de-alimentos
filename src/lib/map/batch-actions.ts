'use server'
import { revalidatePath } from 'next/cache'
import { canManageMap, getCurrentProfile } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { getTerrainConfig } from '@/lib/map/queries'
import { batchFitError, computeLayout } from '@/lib/map/layout'
import type { ActionResult } from '@/lib/map/plant-actions'
import type { BatchInput } from '@/types/map'

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const NO_PERM = 'No tenés permiso para gestionar el mapa'
const round2 = (n: number) => Math.round(n * 100) / 100
const round3 = (n: number) => Math.round(n * 1000) / 1000

export async function saveBatch(input: BatchInput): Promise<ActionResult> {
    if (!(await canManageMap())) return { error: NO_PERM }
    const me = await getCurrentProfile()

    const name = input.name.trim()
    if (!name || name.length > 120) return { error: 'El nombre es obligatorio (máx. 120 caracteres)' }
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

    const lines = input.lines === 2 ? 2 : 1
    const q = Number(input.quantity)
    if (!Number.isInteger(q) || q < 1 || q > 999) return { error: 'La cantidad debe ser un entero entre 1 y 999' }
    const spacing = Number(input.spacing_m)
    if (!Number.isFinite(spacing) || spacing < 0.05 || spacing > 10) {
        return { error: 'La separación entre plantas debe estar entre 0,05 y 10 m' }
    }
    const gap = lines === 2 ? Number(input.line_gap_m) : 0
    if (lines === 2 && (!Number.isFinite(gap) || gap < 0.05 || gap > 5)) {
        return { error: 'La separación entre líneas debe estar entre 0,05 y 5 m' }
    }
    const lat = Number(input.lateral_m)
    const along = Number(input.along_start_m)
    if (!Number.isFinite(lat) || !Number.isFinite(along)) return { error: 'Posición inválida' }

    const geom = {
        lines, quantity: q,
        spacing_m: round2(spacing), line_gap_m: round2(gap),
        lateral_m: round3(lat), along_start_m: round3(along),
    }

    const layout = computeLayout(await getTerrainConfig())
    const bed = layout.beds.find((b) => b.code === input.bed_code)
    if (!bed) return { error: 'Cantero inexistente' }
    const fit = batchFitError(bed, geom)
    if (fit) return { error: fit }

    const supabase = await createClient()
    const { data: bedRow, error: bedErr } = await supabase.from('beds').select('id').eq('code', input.bed_code).single()
    if (bedErr || !bedRow) return { error: 'No se encontró el cantero en la base' }

    const row = {
        bed_id: bedRow.id,
        category_id: input.category_id || null,
        name,
        scientific_name: sci || null,
        planted_at: planted,
        tags,
        notes: notes || null,
        ...geom,
    }

    if (input.id) {
        // Se descartan las plantas quitadas que ya no existen (si bajó la cantidad o las líneas)
        const { data: cur } = await supabase.from('plant_batches').select('removed_slots').eq('id', input.id).single()
        const removed = ((cur?.removed_slots ?? []) as number[]).filter(
            (s) => Math.floor(s / 1000) < lines && s % 1000 < q
        )
        const { data, error } = await supabase
            .from('plant_batches').update({ ...row, removed_slots: removed }).eq('id', input.id).select('id')
        if (error) return { error: error.message }
        if (!data?.length) return { error: 'La base rechazó el cambio (permisos)' }
        revalidatePath('/mapa')
        return { ok: true, id: input.id }
    }

    const { data, error } = await supabase
        .from('plant_batches').insert({ ...row, created_by: me?.id }).select('id').single()
    if (error || !data) return { error: error?.message ?? 'No se pudo guardar' }
    revalidatePath('/mapa')
    return { ok: true, id: data.id }
}

/** Reemplaza la lista de plantas quitadas (muertas) de un lote. */
export async function setRemovedSlots(batchId: string, slots: number[]): Promise<ActionResult> {
    if (!(await canManageMap())) return { error: NO_PERM }
    const supabase = await createClient()
    const { data: b, error: e1 } = await supabase
        .from('plant_batches').select('quantity, lines').eq('id', batchId).single()
    if (e1 || !b) return { error: 'No se encontró el lote' }

    const clean = [...new Set(slots)].filter(
        (s) => Number.isInteger(s) && Math.floor(s / 1000) < b.lines && s % 1000 < b.quantity
    )
    const { data, error } = await supabase
        .from('plant_batches').update({ removed_slots: clean }).eq('id', batchId).select('id')
    if (error) return { error: error.message }
    if (!data?.length) return { error: 'La base rechazó el cambio (permisos)' }
    revalidatePath('/mapa')
    return { ok: true }
}

export async function deleteBatch(id: string): Promise<ActionResult> {
    if (!(await canManageMap())) return { error: NO_PERM }
    const supabase = await createClient()
    const { data, error } = await supabase.from('plant_batches').delete().eq('id', id).select('id')
    if (error) return { error: error.message }
    if (!data?.length) return { error: 'La base rechazó el cambio (permisos)' }
    revalidatePath('/mapa')
    return { ok: true }
}