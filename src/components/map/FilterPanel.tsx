'use client'
import { useState } from 'react'
import { norm } from '@/lib/map/species'
import type { PlantCategory } from '@/types/map'

interface Props {
    categories: PlantCategory[]
    allTags: string[]
    filterCats: string[]
    filterTags: string[]
    onToggleCat: (id: string) => void
    onToggleTag: (tag: string) => void
    onClear: () => void
    onClose: () => void
}

const stop = {
    onPointerDown: (e: React.PointerEvent) => e.stopPropagation(),
    onClick: (e: React.MouseEvent) => e.stopPropagation(),
}

/**
 * Desplegable de filtros del mapa.
 * Secciones colapsables (acordeón) y un buscador que va filtrando categorías y etiquetas.
 */
export function FilterPanel({
    categories, allTags, filterCats, filterTags, onToggleCat, onToggleTag, onClear, onClose,
}: Props) {
    const [query, setQuery] = useState('')
    const [openCats, setOpenCats] = useState(true)
    const [openTags, setOpenTags] = useState(true)

    const q = norm(query)
    const searching = q.length > 0
    // Lo seleccionado se muestra siempre, aunque no coincida con la búsqueda
    const cats = categories.filter((c) => !q || norm(c.name).includes(q) || filterCats.includes(c.id))
    const tags = allTags.filter((t) => !q || norm(t).includes(q) || filterTags.includes(t))
    const active = filterCats.length + filterTags.length

    const arrow = (open: boolean) => (searching ? '' : open ? '▲' : '▼')

    return (
        <div data-no-zoom {...stop}
            className="absolute left-2 top-[4.75rem] z-20 max-h-[60%] w-[min(20rem,calc(100%-4rem))] touch-pan-y space-y-3 overflow-y-auto rounded-2xl border border-line bg-ivory p-3 text-ink shadow-xl">
            <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold">Filtros</h2>
                <button onClick={onClose} className="h-11 w-11 text-xl text-stone-500 hover:text-ink" aria-label="Cerrar filtros">✕</button>
            </div>

            <input value={query} onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar categoría o etiqueta…" className="field mt-0" />

            <section className="space-y-1.5">
                <button onClick={() => setOpenCats((o) => !o)}
                    className="flex w-full items-center justify-between text-xs font-bold uppercase tracking-wider text-bark">
                    <span>Categorías ({cats.length})</span>
                    <span className="text-[0.65rem] text-stone-500">{arrow(openCats)}</span>
                </button>
                {(searching || openCats) && (
                    <div className="flex flex-wrap gap-1.5">
                        {cats.length === 0 && <p className="text-sm text-stone-600">Sin coincidencias.</p>}
                        {cats.map((c) => (
                            <button key={c.id} onClick={() => onToggleCat(c.id)}
                                className={`flex min-h-10 items-center gap-1.5 rounded-full border border-line bg-ivory px-3 text-sm font-medium ${filterCats.includes(c.id) ? 'ring-2 ring-river' : ''}`}>
                                {c.name}
                            </button>
                        ))}
                    </div>
                )}
            </section>

            {allTags.length > 0 && (
                <section className="space-y-1.5">
                    <button onClick={() => setOpenTags((o) => !o)}
                        className="flex w-full items-center justify-between text-xs font-bold uppercase tracking-wider text-bark">
                        <span>Etiquetas ({tags.length})</span>
                        <span className="text-[0.65rem] text-stone-500">{arrow(openTags)}</span>
                    </button>
                    {(searching || openTags) && (
                        <div className="flex flex-wrap gap-1.5">
                            {tags.length === 0 && <p className="text-sm text-stone-600">Sin coincidencias.</p>}
                            {tags.map((t) => (
                                <button key={t} onClick={() => onToggleTag(t)}
                                    className={`min-h-10 rounded-lg bg-straw-2/60 px-3 text-sm font-medium text-bark ${filterTags.includes(t) ? 'ring-2 ring-river' : ''}`}>
                                    #{t}
                                </button>
                            ))}
                        </div>
                    )}
                </section>
            )}

            {active > 0 && (
                <button onClick={onClear} className="btn w-full text-sm">Limpiar filtros ({active})</button>
            )}
        </div>
    )
}
