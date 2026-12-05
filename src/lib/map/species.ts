import type { PlantCategory, Species } from '@/types/map'

/** Para buscar sin importar mayúsculas ni tildes ("citrico" encuentra "Cítrico"). */
export const norm = (s: string) =>
    s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

/** Todas las etiquetas que ya existen en el catálogo (sin repetir, ordenadas). */
export const allTagsOf = (species: Species[]) => [...new Set(species.flatMap((s) => s.tags))].sort()

export interface SpeciesGroup { id: string | null; name: string; items: Species[] }

/** Especies agrupadas por categoría (en el orden de las categorías; "Sin categoría" al final). */
export function groupSpecies(species: Species[], categories: PlantCategory[]): SpeciesGroup[] {
    const groups: SpeciesGroup[] = categories.map((c) => ({
        id: c.id, name: c.name, items: species.filter((s) => s.category_id === c.id),
    }))
    const known = new Set(categories.map((c) => c.id))
    groups.push({ id: null, name: 'Sin categoría', items: species.filter((s) => !s.category_id || !known.has(s.category_id)) })
    return groups.filter((g) => g.items.length > 0)
}
