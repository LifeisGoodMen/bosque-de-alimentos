'use client'
import { useState, useTransition } from 'react'
import { saveBatch } from '@/lib/map/batch-actions'
import { batchFitError, bedLabel, bedLimits, type BedRect } from '@/lib/map/layout'
import { fmtNum, toNum } from '@/lib/map/format'
import type { BatchFormValues, PlantCategory } from '@/types/map'
import { Panel } from './Panel'

const input = 'mt-0.5 w-full rounded border bg-white px-2 py-1'

interface Props {
    values: BatchFormValues
    onChange: (v: BatchFormValues) => void
    onClose: () => void
    onSaved: (id: string) => void
    beds: BedRect[]
    categories: PlantCategory[]
}

export function BatchForm({ values, onChange, onClose, onSaved, beds, categories }: Props) {
    const [pending, start] = useTransition()
    const [error, setError] = useState<string | null>(null)
    const [tramo, setTramo] = useState('')

    const set = <K extends keyof BatchFormValues>(k: K, v: BatchFormValues[K]) => onChange({ ...values, [k]: v })
    const bed = beds.find((b) => b.code === values.bed_code)
    const lim = bed ? bedLimits(bed) : null

    const lines = values.lines === '2' ? 2 : 1
    const q = Math.floor(toNum(values.quantity))
    const s = toNum(values.spacing)
    const gap = lines === 2 ? toNum(values.line_gap) : 0
    const lat = toNum(values.lateral)
    const along = toNum(values.along)

    const valid = q >= 1 && s > 0 && Number.isFinite(lat) && Number.isFinite(along) && (lines === 1 || gap > 0)
    const geom = { lines, quantity: q, spacing_m: s, line_gap_m: gap, lateral_m: lat, along_start_m: along }
    const fitErr = valid && bed ? batchFitError(bed, geom) : null
    const tramoLen = valid ? (q - 1) * s : 0

    const onTramo = (text: string) => {
        setTramo(text)
        const t = toNum(text)
        if (Number.isFinite(t) && t >= 0 && s > 0) set('quantity', String(Math.floor(t / s + 1e-9) + 1))
    }

    const submit = () => {
        if (!values.name.trim()) { setError('Falta el nombre'); return }
        if (!valid) { setError('Revisá cantidad, separación y posición'); return }
        if (fitErr) { setError(fitErr); return }
        setError(null)
        start(async () => {
            const res = await saveBatch({
                id: values.id,
                bed_code: values.bed_code,
                name: values.name,
                scientific_name: values.scientific_name,
                category_id: values.category_id || null,
                planted_at: values.planted_at || null,
                tags: values.tags.split(','),
                notes: values.notes,
                lines, quantity: q, spacing_m: s, line_gap_m: lines === 2 ? gap : 0.4,
                lateral_m: lat, along_start_m: along,
            })
            if (res.ok && res.id) onSaved(res.id)
            else setError(res.error ?? 'Error')
        })
    }

    return (
        <Panel
            title={values.id ? 'Editar lote' : 'Nuevo lote'}
            onClose={onClose}
            footer={
                <>
                    {(error || fitErr) && <p className="text-sm text-red-600">{error ?? fitErr}</p>}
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
                Tocá el mapa o arrastrá el marcador para ubicar el <b>inicio</b> del lote (cerca de la puerta). La vista previa muestra todas las plantas.
            </p>

            <label className="block text-sm">Nombre común *
                <input className={input} placeholder="Tomate" value={values.name} onChange={(e) => set('name', e.target.value)} />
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
                <input className={input} value={values.tags} onChange={(e) => set('tags', e.target.value)} />
            </label>
            <label className="block text-sm">Notas
                <textarea rows={2} className={input} value={values.notes} onChange={(e) => set('notes', e.target.value)} />
            </label>

            <section className="space-y-2 rounded border bg-stone-50 p-2">
                <h3 className="text-xs font-semibold uppercase text-stone-500">Líneas de cultivo</h3>
                <div className="flex gap-2 text-sm">
                    {(['1', '2'] as const).map((n) => (
                        <button key={n} type="button" onClick={() => set('lines', n)}
                            className={`flex-1 rounded border py-1 ${values.lines === n ? 'border-emerald-700 bg-emerald-50 font-medium' : 'bg-white'}`}>
                            {n} {n === '1' ? 'línea' : 'líneas'}
                        </button>
                    ))}
                </div>
                <div className="grid grid-cols-2 gap-2">
                    <label className="block text-sm">Cantidad por línea
                        <input inputMode="numeric" className={input} value={values.quantity} onChange={(e) => set('quantity', e.target.value)} />
                    </label>
                    <label className="block text-sm">Separación (m)
                        <input inputMode="decimal" className={input} value={values.spacing} onChange={(e) => set('spacing', e.target.value)} />
                    </label>
                </div>
                <label className="block text-sm">…o indicá el largo del tramo (m)
                    <input inputMode="decimal" className={input} placeholder={valid ? fmtNum(tramoLen) : ''}
                        value={tramo} onChange={(e) => onTramo(e.target.value)} />
                </label>
                {lines === 2 && (
                    <label className="block text-sm">Separación entre las dos líneas (m)
                        <input inputMode="decimal" className={input} value={values.line_gap} onChange={(e) => set('line_gap', e.target.value)} />
                    </label>
                )}
                {valid && (
                    <p className="text-xs text-stone-600">
                        Total: <b>{q * lines}</b> plantas · tramo de {fmtNum(tramoLen)} m (de {fmtNum(along)} a {fmtNum(along + tramoLen)} m)
                    </p>
                )}
            </section>

            <section className="space-y-2 rounded border bg-stone-50 p-2">
                <h3 className="text-xs font-semibold uppercase text-stone-500">Posición</h3>
                <label className="block text-sm">Cantero
                    <select className={input} value={values.bed_code} onChange={(e) => set('bed_code', e.target.value)}>
                        {beds.map((b) => <option key={b.code} value={b.code}>{bedLabel(b.code)}</option>)}
                    </select>
                </label>
                <div className="grid grid-cols-2 gap-2">
                    <label className="block text-sm">Lateral del centro (m)
                        <input inputMode="decimal" className={input} value={values.lateral} onChange={(e) => set('lateral', e.target.value)} />
                    </label>
                    <label className="block text-sm">Inicio a lo largo (m)
                        <input inputMode="decimal" className={input} value={values.along} onChange={(e) => set('along', e.target.value)} />
                    </label>
                </div>
                {lim && (
                    <p className="text-xs text-stone-600">
                        Lateral de −{fmtNum(lim.maxLateral)} a +{fmtNum(lim.maxLateral)}. A lo largo de 0 a {fmtNum(lim.maxAlong)}{' '}
                        ({bed?.role === 'top' ? '0 = extremo izquierdo' : '0 = extremo de la puerta'}).
                    </p>
                )}
            </section>
        </Panel>
    )
}