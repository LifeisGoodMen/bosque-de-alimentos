'use client'
import { useState, useTransition } from 'react'
import { deleteSpecies, saveSpecies } from '@/lib/map/species-actions'
import type { PlantCategory, Species } from '@/types/map'

interface Props {
    initial?: Species            // si viene, se edita; si no, se crea
    defaultName?: string
    categories: PlantCategory[]
    allTags: string[]            // etiquetas que ya existen (para elegirlas sin repetir)
    onSaved: (s: Species) => void
    onCancel: () => void
    onDeleted?: () => void
}

/** Alta y edición de una especie del catálogo. */
export function SpeciesForm({ initial, defaultName = '', categories, allTags, onSaved, onCancel, onDeleted }: Props) {
    const [name, setName] = useState(initial?.name ?? defaultName)
    const [sci, setSci] = useState(initial?.scientific_name ?? '')
    const [categoryId, setCategoryId] = useState(initial?.category_id ?? '')
    const [color, setColor] = useState(initial?.color ?? '#4D7C0F')
    const [tags, setTags] = useState<string[]>(initial?.tags ?? [])
    const [newTag, setNewTag] = useState('')
    const [notes, setNotes] = useState(initial?.notes ?? '')
    const [error, setError] = useState<string | null>(null)
    const [pending, start] = useTransition()

    // Opciones: las existentes + las que se agregaron en este formulario
    const options = [...new Set([...allTags, ...tags])].sort()

    const toggle = (t: string) => setTags((cur) => (cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t]))

    const addTag = () => {
        const t = newTag.trim().toLowerCase()
        if (!t) return
        const existing = options.find((o) => o.toLowerCase() === t) ?? t   // si ya existe, se elige esa
        setTags((cur) => (cur.includes(existing) ? cur : [...cur, existing]))
        setNewTag('')
    }

    const submit = () =>
        start(async () => {
            const res = await saveSpecies({
                id: initial?.id, name, scientific_name: sci, category_id: categoryId || null,
                color, tags, notes,
            })
            if (res.ok && res.species) onSaved(res.species)
            else setError(res.error ?? 'Error')
        })

    const remove = () => {
        if (!initial || !confirm(`¿Eliminar la especie "${initial.name}"?`)) return
        start(async () => {
            const res = await deleteSpecies(initial.id)
            if (res.ok) onDeleted?.()
            else setError(res.error ?? 'Error')
        })
    }

    return (
        <div className="space-y-3 rounded-xl border border-forest bg-paper p-3">
            <h3 className="font-display text-base font-semibold">{initial ? 'Editar especie' : 'Nueva especie'}</h3>

            <label className="block text-sm font-semibold">Nombre común *
                <input className="field" value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label className="block text-sm font-semibold">Nombre científico
                <input className="field italic" value={sci} onChange={(e) => setSci(e.target.value)} />
            </label>
            <label className="block text-sm font-semibold">Categoría
                <select className="field" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                    <option value="">Sin categoría</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
            </label>
            <label className="flex items-center justify-between gap-3 text-sm font-semibold">
                Color en el mapa
                <input type="color" value={color} onChange={(e) => setColor(e.target.value)}
                    className="h-11 w-16 cursor-pointer rounded-lg" />
            </label>

            <div className="space-y-2">
                <p className="text-sm font-semibold">Etiquetas</p>
                {options.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                        {options.map((t) => (
                            <button key={t} type="button" onClick={() => toggle(t)} aria-pressed={tags.includes(t)}
                                className={`min-h-10 rounded-lg border px-3 text-sm font-medium ${
                                    tags.includes(t) ? 'border-forest bg-emerald-50 text-forest' : 'border-line bg-ivory text-bark'}`}>
                                #{t}
                            </button>
                        ))}
                    </div>
                )}
                <div className="flex gap-2">
                    <input className="field mt-0 min-w-0 flex-1" placeholder="Nueva etiqueta…" value={newTag}
                        onChange={(e) => setNewTag(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTag() } }} />
                    <button type="button" onClick={addTag} disabled={!newTag.trim()} className="btn px-3">＋</button>
                </div>
            </div>

            <label className="block text-sm font-semibold">Notas de la especie
                <textarea rows={2} className="field" value={notes} onChange={(e) => setNotes(e.target.value)} />
            </label>

            {error && <p className="text-sm text-red-600">{error}</p>}
            <div className="flex flex-wrap gap-2">
                <button type="button" onClick={submit} disabled={pending || !name.trim()} className="btn btn-primary flex-1">
                    {pending ? 'Guardando…' : 'Guardar especie'}
                </button>
                <button type="button" onClick={onCancel} disabled={pending} className="btn">Cancelar</button>
            </div>
            {initial && (
                <button type="button" onClick={remove} disabled={pending} className="btn btn-danger w-full">Eliminar especie</button>
            )}
        </div>
    )
}
