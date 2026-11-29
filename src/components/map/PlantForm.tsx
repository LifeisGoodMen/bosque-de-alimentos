'use client'
import { useState, useTransition } from 'react'
import { savePlant } from '@/lib/map/plant-actions'
import { bedLabel, bedLimits, type BedRect } from '@/lib/map/layout'
import { fmtNum, toNum } from '@/lib/map/format'
import type { PlantCategory, PlantFormValues } from '@/types/map'
import { Panel } from './Panel'

const input = 'mt-0.5 w-full rounded border bg-white px-2 py-1'

interface Props {
    values: PlantFormValues
    onChange: (v: PlantFormValues) => void
    onClose: () => void
    onSaved: (id: string) => void
    beds: BedRect[]
    categories: PlantCategory[]
}

export function PlantForm({ values, onChange, onClose, onSaved, beds, categories }: Props) {
    const [pending, start] = useTransition()
    const [error, setError] = useState<string | null>(null)

    const set = <K extends keyof PlantFormValues>(k: K, v: PlantFormValues[K]) => onChange({ ...values, [k]: v })
    const bed = beds.find((b) => b.code === values.bed_code)
    const lim = bed ? bedLimits(bed) : null
    const isTop = bed?.role === 'top'

    const submit = () => {
        const lateral = toNum(values.lateral)
        const along = toNum(values.along)
        if (!values.common_name.trim()) { setError('Falta el nombre común'); return }
        if (!Number.isFinite(lateral) || !Number.isFinite(along)) { setError('Posición inválida'); return }
        if (lim && (Math.abs(lateral) > lim.maxLateral || along < 0 || along > lim.maxAlong)) {
            setError('La posición queda fuera del cantero'); return
        }
        setError(null)
        start(async () => {
            const res = await savePlant({
                id: values.id,
                bed_code: values.bed_code,
                common_name: values.common_name,
                scientific_name: values.scientific_name,
                category_id: values.category_id || null,
                planted_at: values.planted_at || null,
                tags: values.tags.split(','),
                notes: values.notes,
                lateral_m: lateral,
                along_m: along,
            })
            if (res.ok && res.id) onSaved(res.id)
            else setError(res.error ?? 'Error')
        })
    }

    return (
        <Panel
            title={values.id ? 'Editar planta' : 'Nueva planta'}
            onClose={onClose}
            footer={
                <>
                    {error && <p className="text-sm text-red-600">{error}</p>}
                    <div className="flex gap-2">
                        <button onClick={submit} disabled={pending}
                            className="flex-1 rounded bg-emerald-700 py-1.5 text-white disabled:opacity-40">
                            {pending ? 'Guardando…' : 'Confirmar'}
                        </button>
                        <button onClick={onClose} disabled={pending} className="rounded border px-3 py-1.5">Cancelar</button>
                    </div>
                </>
            }
        >
            <p className="rounded bg-amber-50 p-2 text-xs text-amber-800">
                Tocá el mapa o arrastrá el marcador para ubicarla, o escribí los valores. Hasta confirmar, no queda fija.
            </p>

            <label className="block text-sm">Nombre común *
                <input className={input} value={values.common_name} onChange={(e) => set('common_name', e.target.value)} />
            </label>
            <label className="block text-sm">Nombre científico
                <input className={`${input} italic`} value={values.scientific_name} onChange={(e) => set('scientific_name', e.target.value)} />
            </label>
            <label className="block text-sm">Categoría
                <select className={input} value={values.category_id} onChange={(e) => set('category_id', e.target.value)}>
                    <option value="">Sin categoría</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
            </label>
            <label className="block text-sm">Fecha de plantado
                <input type="date" className={input} value={values.planted_at} onChange={(e) => set('planted_at', e.target.value)} />
            </label>
            <label className="block text-sm">Etiquetas (separadas por coma)
                <input className={input} placeholder="nativa, fija nitrógeno" value={values.tags} onChange={(e) => set('tags', e.target.value)} />
            </label>
            <label className="block text-sm">Notas
                <textarea rows={3} className={input} value={values.notes} onChange={(e) => set('notes', e.target.value)} />
            </label>

            <section className="space-y-2 rounded border bg-stone-50 p-2">
                <h3 className="text-xs font-semibold uppercase text-stone-500">Posición</h3>
                <label className="block text-sm">Cantero
                    <select className={input} value={values.bed_code} onChange={(e) => set('bed_code', e.target.value)}>
                        {beds.map((b) => <option key={b.code} value={b.code}>{bedLabel(b.code)}</option>)}
                    </select>
                </label>
                <div className="grid grid-cols-2 gap-2">
                    <label className="block text-sm">Lateral (m)
                        <input inputMode="decimal" className={input} value={values.lateral} onChange={(e) => set('lateral', e.target.value)} />
                    </label>
                    <label className="block text-sm">A lo largo (m)
                        <input inputMode="decimal" className={input} value={values.along} onChange={(e) => set('along', e.target.value)} />
                    </label>
                </div>
                {lim && (
                    <p className="text-xs text-stone-600">
                        Lateral de −{fmtNum(lim.maxLateral)} a +{fmtNum(lim.maxLateral)}:{' '}
                        {isTop ? '+ hacia la puerta' : '+ derecha, − izquierda (mirando desde la puerta)'}.
                        {' '}A lo largo de 0 a {fmtNum(lim.maxAlong)}:{' '}
                        {isTop ? '0 = extremo izquierdo.' : '0 = extremo de la puerta.'}
                    </p>
                )}
            </section>
        </Panel>
    )
}