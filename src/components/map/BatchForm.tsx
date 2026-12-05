'use client'
import { useState, useTransition } from 'react'
import { createPlantLine, saveBatch } from '@/lib/map/batch-actions'
import { BED_TYPES, bedTypeOf } from '@/config/beds'
import { batchFitError, bedLabel, bedLimits, type BedRect } from '@/lib/map/layout'
import { fmtNum, toNum } from '@/lib/map/format'
import type { BatchFormValues, PlantCategory, Species } from '@/types/map'
import { Panel } from './Panel'
import { SpeciesPicker } from './SpeciesPicker'

const input = 'field'

interface Props {
    values: BatchFormValues
    onChange: (v: BatchFormValues) => void
    onClose: () => void
    onSaved: (id?: string) => void   // sin id cuando se cargaron plantas individuales
    beds: BedRect[]
    categories: PlantCategory[]
    species: Species[]
    allTags: string[]
}

export function BatchForm({ values, onChange, onClose, onSaved, beds, categories, species, allTags }: Props) {
    const [pending, start] = useTransition()
    const [error, setError] = useState<string | null>(null)
    const [tramo, setTramo] = useState('')

    const set = <K extends keyof BatchFormValues>(k: K, v: BatchFormValues[K]) => onChange({ ...values, [k]: v })
    const bed = beds.find((b) => b.code === values.bed_code)
    const lim = bed ? bedLimits(bed) : null

    // Cómo se guarda: lote (grupo) o plantas individuales. Por defecto, según el tipo de cantero.
    const mode = values.id ? 'lote' : values.mode === 'auto' ? BED_TYPES[bedTypeOf(values.bed_code)].loadMode : values.mode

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
        if (!values.species_id) { setError('Elegí una especie'); return }
        if (!valid) { setError('Revisá cantidad, separación y posición'); return }
        if (fitErr) { setError(fitErr); return }
        setError(null)
        start(async () => {
            const input = {
                id: values.id,
                bed_code: values.bed_code,
                species_id: values.species_id,
                planted_at: values.planted_at || null,
                notes: values.notes,
                lines, quantity: q, spacing_m: s, line_gap_m: lines === 2 ? gap : 0.4,
                lateral_m: lat, along_start_m: along,
            }
            const res = mode === 'individual' ? await createPlantLine(input) : await saveBatch(input)
            if (res.ok && mode === 'individual') { onSaved(); return }
            if (res.ok && res.id) onSaved(res.id)
            else setError(res.error ?? 'Error')
        })
    }

    return (
        <Panel
            title={values.id ? 'Editar lote' : mode === 'individual' ? 'Cargar línea de plantas' : 'Nuevo lote'}
            onClose={onClose}
            footer={
                <>
                    {(error || fitErr) && <p className="text-sm text-red-600">{error ?? fitErr}</p>}
                    <div className="flex gap-2">
                        <button onClick={submit} disabled={pending}
                            className="btn btn-primary flex-1">
                            {pending ? 'Guardando…' : 'Confirmar'}
                        </button>
                        <button onClick={onClose} disabled={pending} className="btn">Cancelar</button>
                    </div>
                </>
            }
        >
            <p className="rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-800">
                Tocá el mapa o arrastrá el marcador para ubicar el <b>inicio</b> (cerca de la puerta). La vista previa muestra todas las plantas.
            </p>

            {!values.id && (
                <section className="space-y-2">
                    <p className="text-sm font-semibold">Cómo se guarda</p>
                    <div className="flex gap-2">
                        {([['individual', '🌱 Plantas individuales'], ['lote', '📦 Lote']] as const).map(([m, label]) => (
                            <button key={m} type="button" onClick={() => set('mode', m)} aria-pressed={mode === m}
                                className={`btn flex-1 px-2 text-sm ${mode === m ? 'border-forest bg-emerald-50' : ''}`}>
                                {label}
                            </button>
                        ))}
                    </div>
                    <p className="text-xs text-stone-600">
                        {mode === 'individual'
                            ? 'Cada planta se selecciona sola y tiene su propia fecha. Ideal para árboles.'
                            : 'Se maneja como un grupo y se pueden quitar plantas sueltas. Ideal para cultivos de producción.'}
                    </p>
                </section>
            )}

            <SpeciesPicker species={species} categories={categories} allTags={allTags}
                value={values.species_id} onChange={(id) => set('species_id', id)} />
            <label className="block text-sm font-semibold">Fecha de plantado
                <input type="date" className={input} value={values.planted_at} onChange={(e) => set('planted_at', e.target.value)} />
            </label>
            <label className="block text-sm font-semibold">Nota (opcional)
                <textarea rows={2} className={input} value={values.notes} onChange={(e) => set('notes', e.target.value)} />
            </label>

            <section className="space-y-2 rounded-xl border border-line bg-paper p-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-bark">Líneas de cultivo</h3>
                <div className="flex gap-2 text-sm">
                    {(['1', '2'] as const).map((n) => (
                        <button key={n} type="button" onClick={() => set('lines', n)}
                            className={`btn flex-1 ${values.lines === n ? 'border-forest bg-emerald-50' : ''}`}>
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

            <section className="space-y-2 rounded-xl border border-line bg-paper p-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-bark">Posición</h3>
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