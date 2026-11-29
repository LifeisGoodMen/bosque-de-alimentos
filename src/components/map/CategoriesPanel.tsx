'use client'
import { useState, useTransition } from 'react'
import { deleteCategory, saveCategory } from '@/lib/map/plant-actions'
import type { PlantCategory } from '@/types/map'
import { Panel } from './Panel'

function Row({ cat }: { cat?: PlantCategory }) {
    const [name, setName] = useState(cat?.name ?? '')
    const [color, setColor] = useState(cat?.color ?? '#16a34a')
    const [err, setErr] = useState<string | null>(null)
    const [pending, start] = useTransition()

    const dirty = cat
        ? name !== cat.name || color.toLowerCase() !== cat.color.toLowerCase()
        : name.trim() !== ''

    const save = () =>
        start(async () => {
            const res = await saveCategory({ id: cat?.id, name, color })
            if (res.error) setErr(res.error)
            else { setErr(null); if (!cat) setName('') }
        })

    const remove = () => {
        if (!cat || !confirm(`¿Eliminar "${cat.name}"? Sus plantas quedan sin categoría.`)) return
        start(async () => {
            const res = await deleteCategory(cat.id)
            if (res.error) setErr(res.error)
        })
    }

    return (
        <div className="space-y-1">
            <div className="flex items-center gap-2">
                <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-8 w-9 shrink-0" />
                <input value={name} onChange={(e) => setName(e.target.value)}
                    placeholder={cat ? '' : 'Nueva categoría…'}
                    className="min-w-0 flex-1 rounded border bg-white px-2 py-1 text-sm" />
                <button onClick={save} disabled={pending || !dirty}
                    className="rounded bg-emerald-700 px-2 py-1 text-sm text-white disabled:opacity-30">
                    {cat ? '✔' : '＋'}
                </button>
                {cat && (
                    <button onClick={remove} disabled={pending} className="text-sm text-red-600 disabled:opacity-30">🗑</button>
                )}
            </div>
            {err && <p className="text-xs text-red-600">{err}</p>}
        </div>
    )
}

export function CategoriesPanel({ categories, onClose }: { categories: PlantCategory[]; onClose: () => void }) {
    return (
        <Panel title="Categorías" onClose={onClose}>
            {categories.map((c) => <Row key={c.id} cat={c} />)}
            <div className="border-t pt-3"><Row /></div>
        </Panel>
    )
}