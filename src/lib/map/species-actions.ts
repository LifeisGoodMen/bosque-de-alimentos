'use server'
import { revalidatePath } from 'next/cache'
import { canManageMap } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import type { Species, SpeciesInput } from '@/types/map'

export type SpeciesResult = { ok?: boolean; error?: string; species?: Species }

const HEX_RE = /^#[0-9a-f]{6}$/i
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const NO_PERM = 'No tenés permiso para gestionar el mapa'
const COLUMNS = 'id, name, scientific_name, category_id, color, tags, notes'

export async function saveSpecies(input: SpeciesInput): Promise<SpeciesResult> {
    if (!(await canManageMap())) return { error: NO_PERM }

    const name = input.name.trim()
    if (!name || name.length > 120) return { error: 'El nombre es obligatorio (máx. 120 caracteres)' }
    const sci = input.scientific_name.trim()
    if (sci.length > 120) return { error: 'El nombre científico es demasiado largo' }
    const notes = input.notes.trim()
    if (notes.length > 1000) return { error: 'Las notas son demasiado largas (máx. 1000)' }
    if (!HEX_RE.test(input.color)) return { error: 'Color inválido' }
    if (input.category_id && !UUID_RE.test(input.category_id)) return { error: 'Categoría inválida' }

    // Etiquetas siempre en minúscula: así no hay "Cítrico" y "cítrico" por separado
    const tags = [...new Set(input.tags.map((t) => t.trim().toLowerCase()).filter(Boolean))]
    if (tags.length > 10 || tags.some((t) => t.length > 30)) {
        return { error: 'Hasta 10 etiquetas de 30 caracteres como máximo' }
    }

    const row = {
        name, scientific_name: sci || null, category_id: input.category_id || null,
        color: input.color, tags, notes: notes || null,
    }
    const supabase = await createClient()
    const res = input.id
        ? await supabase.from('species').update(row).eq('id', input.id).select(COLUMNS).maybeSingle()
        : await supabase.from('species').insert(row).select(COLUMNS).single()

    if (res.error) {
        return { error: res.error.code === '23505' ? 'Ya existe una especie con ese nombre' : res.error.message }
    }
    if (!res.data) return { error: 'La base rechazó el cambio (permisos)' }
    revalidatePath('/mapa')
    return { ok: true, species: { ...(res.data as Species), tags: (res.data as Species).tags ?? [] } }
}

export async function deleteSpecies(id: string): Promise<SpeciesResult> {
    if (!(await canManageMap())) return { error: NO_PERM }
    const supabase = await createClient()
    const { data, error } = await supabase.from('species').delete().eq('id', id).select('id')
    if (error) {
        return {
            error: error.code === '23503'
                ? 'Hay plantas o lotes de esta especie. Eliminalos primero.'
                : error.message,
        }
    }
    if (!data?.length) return { error: 'La base rechazó el cambio (permisos)' }
    revalidatePath('/mapa')
    return { ok: true }
}
