'use client'
import { useMemo, useState } from 'react'
import { norm } from '@/lib/map/species'
import type { PlantCategory, Species } from '@/types/map'
import { SpeciesForm } from './SpeciesForm'

interface Props {
    species: Species[]
    categories: PlantCategory[]
    allTags: string[]
    value: string                    // id de la especie elegida ('' = ninguna)
    onChange: (id: string) => void
}

const MAX_RESULTS = 8

/** Buscador de especies. Si no existe, permite crearla ahí mismo. */
export function SpeciesPicker({ species, categories, allTags, value, onChange }: Props) {
    const [query, setQuery] = useState('')
    const [changing, setChanging] = useState(false)
    const [creating, setCreating] = useState(false)
    const [created, setCreated] = useState<Species | null>(null)   // recién creada (hasta que llegue al catálogo)

    const catName = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories])
    const selected = species.find((s) => s.id === value) ?? (created?.id === value ? created : undefined)

    const q = norm(query)
    const results = useMemo(
        () => species
            .filter((s) => !q || norm(s.name).includes(q) || norm(s.scientific_name ?? '').includes(q))
            .slice(0, MAX_RESULTS),
        [species, q]
    )
    const exact = species.some((s) => norm(s.name) === q)

    if (selected && !changing) {
        return (
            <div className="space-y-1">
                <p className="text-sm font-semibold">Especie *</p>
                <div className="flex items-center gap-3 rounded-xl border border-forest bg-emerald-50 p-2.5">
                    <i className="inline-block h-4 w-4 shrink-0 rounded-full border border-line" style={{ background: selected.color }} aria-hidden />
                    <div className="min-w-0 flex-1">
                        <div className="truncate font-semibold">{selected.name}</div>
                        {selected.scientific_name && <div className="truncate text-xs italic text-stone-600">{selected.scientific_name}</div>}
                    </div>
                    <button type="button" onClick={() => setChanging(true)} className="btn px-3 text-sm">Cambiar</button>
                </div>
            </div>
        )
    }

    if (creating) {
        return (
            <SpeciesForm
                defaultName={query.trim()} categories={categories} allTags={allTags}
                onCancel={() => setCreating(false)}
                onSaved={(sp) => { setCreated(sp); onChange(sp.id); setCreating(false); setChanging(false); setQuery('') }}
            />
        )
    }

    return (
        <div className="space-y-2">
            <label className="block text-sm font-semibold">Especie *
                <input className="field" placeholder="Buscar por nombre…" value={query}
                    onChange={(e) => setQuery(e.target.value)} autoComplete="off" />
            </label>
            <ul className="space-y-1">
                {results.map((s) => (
                    <li key={s.id}>
                        <button type="button" onClick={() => { onChange(s.id); setChanging(false); setQuery('') }}
                            className="flex min-h-11 w-full items-center gap-3 rounded-xl border border-line bg-ivory px-3 text-left hover:border-forest">
                            <i className="inline-block h-3.5 w-3.5 shrink-0 rounded-full border border-line" style={{ background: s.color }} aria-hidden />
                            <span className="min-w-0 flex-1">
                                <span className="block truncate font-medium">{s.name}</span>
                                {s.category_id && catName.get(s.category_id) && (
                                    <span className="block truncate text-xs text-stone-500">{catName.get(s.category_id)}</span>
                                )}
                            </span>
                        </button>
                    </li>
                ))}
            </ul>
            {species.length === 0 && <p className="text-sm text-stone-600">Todavía no hay especies. Creá la primera.</p>}
            {query.trim() && !exact && (
                <button type="button" onClick={() => setCreating(true)} className="btn w-full text-forest">
                    ＋ Crear “{query.trim()}”
                </button>
            )}
            {selected && (
                <button type="button" onClick={() => { setChanging(false); setQuery('') }} className="min-h-11 w-full text-sm text-stone-600 underline">
                    Dejar la especie actual
                </button>
            )}
        </div>
    )
}
