'use client'
import { useMemo, useState } from 'react'
import { allTagsOf, groupSpecies } from '@/lib/map/species'
import type { PlantCategory, Species } from '@/types/map'
import { Panel } from './Panel'
import { SpeciesForm } from './SpeciesForm'

interface Props {
    species: Species[]
    categories: PlantCategory[]
    counts: Record<string, number>   // cuántas plantas tiene cada especie en el mapa
    onClose: () => void
}

/** Catálogo de especies agrupado por categoría. */
export function SpeciesPanel({ species, categories, counts, onClose }: Props) {
    const [editing, setEditing] = useState<Species | 'new' | null>(null)
    const groups = useMemo(() => groupSpecies(species, categories), [species, categories])
    const tags = useMemo(() => allTagsOf(species), [species])

    return (
        <Panel title="Especies" onClose={onClose}>
            {editing ? (
                <SpeciesForm
                    initial={editing === 'new' ? undefined : editing}
                    categories={categories} allTags={tags}
                    onCancel={() => setEditing(null)}
                    onSaved={() => setEditing(null)}
                    onDeleted={() => setEditing(null)}
                />
            ) : (
                <>
                    <button onClick={() => setEditing('new')} className="btn btn-primary w-full">＋ Nueva especie</button>
                    {groups.length === 0 && <p className="text-sm text-stone-600">Todavía no hay especies cargadas.</p>}
                    {groups.map((g) => (
                        <section key={g.id ?? 'none'} className="space-y-1.5">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-bark">{g.name} ({g.items.length})</h3>
                            <ul className="space-y-1">
                                {g.items.map((s) => (
                                    <li key={s.id}>
                                        <button onClick={() => setEditing(s)}
                                            className="flex min-h-12 w-full items-center gap-3 rounded-xl border border-line bg-ivory px-3 text-left hover:border-forest">
                                            <i className="inline-block h-3.5 w-3.5 shrink-0 rounded-full border border-line" style={{ background: s.color }} aria-hidden />
                                            <span className="min-w-0 flex-1">
                                                <span className="block truncate font-medium">{s.name}</span>
                                                {s.scientific_name && <span className="block truncate text-xs italic text-stone-500">{s.scientific_name}</span>}
                                            </span>
                                            <span className="shrink-0 text-xs text-stone-500">{counts[s.id] ?? 0} en el mapa</span>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    ))}
                </>
            )}
        </Panel>
    )
}
