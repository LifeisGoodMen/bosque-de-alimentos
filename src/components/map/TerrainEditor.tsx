'use client'
import { useState, useTransition } from 'react'
import { saveTerrain } from '@/lib/map/actions'
import type { TerrainConfig } from '@/types/map'

type NumKey = Exclude<keyof TerrainConfig, 'id' | 'name' | 'fence_color' | 'bed_color'>

const FIELDS: { title: string; items: { key: NumKey; label: string; hint?: string }[] }[] = [
    {
        title: 'Cerco y puerta', items: [
            { key: 'fence_margin_side_m', label: 'Margen cerco a canteros, laterales (m)' },
            { key: 'fence_margin_top_m', label: 'Margen cerco a canteros, fondo (m)' },
            { key: 'door_gap_m', label: 'Espacio puerta a canteros (m)', hint: '≈ 2 m' },
            { key: 'door_width_m', label: 'Ancho de la puerta (m)' },
        ]
    },
    {
        title: 'Canteros', items: [
            { key: 'bed_width_m', label: 'Ancho de cantero (m)', hint: '1,20' },
            { key: 'bed_length_m', label: 'Largo de canteros internos (m)', hint: '35' },
            { key: 'path_width_m', label: 'Camino entre canteros (m)', hint: '0,80' },
            { key: 'top_bed_thickness_m', label: 'Grosor cantero del fondo (m)' },
            { key: 'top_gap_m', label: 'Camino entre U y canteros internos (m)', hint: '≈ 1 m' },
        ]
    },
]

interface Props {
    saved: TerrainConfig
    draft: TerrainConfig
    onChange: (c: TerrainConfig) => void
}

export function TerrainEditor({ saved, draft, onChange }: Props) {
    const [open, setOpen] = useState(false)
    const [pending, start] = useTransition()
    const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
    // Texto crudo de los inputs, para poder escribir "1," sin que se rompa
    const [raw, setRaw] = useState<Record<string, string>>({})

    const dirty = JSON.stringify(saved) !== JSON.stringify(draft)

    const setNum = (key: NumKey, text: string) => {
        setRaw((r) => ({ ...r, [key]: text }))
        const n = Number(text.replace(',', '.'))
        if (text.trim() !== '' && Number.isFinite(n)) onChange({ ...draft, [key]: n })
    }

    const discard = () => { setRaw({}); setMsg(null); onChange(saved) }

    const save = () =>
        start(async () => {
            setMsg(null)
            const res = await saveTerrain(draft)
            if (res.ok) { setRaw({}); setMsg({ ok: true, text: 'Guardado ✔' }) }
            else setMsg({ ok: false, text: res.error ?? 'Error' })
        })

    if (!open) {
        return (
            <button onClick={() => setOpen(true)}
                className="btn absolute left-3 top-[4.75rem] z-10 text-sm shadow-sm">
                ⚙ Editar terreno
            </button>
        )
    }

    return (
        <aside data-no-zoom className="absolute inset-x-0 bottom-0 z-10 flex max-h-[60%] flex-col rounded-t-3xl border border-line bg-ivory text-ink shadow-xl sm:inset-x-auto sm:bottom-auto sm:left-3 sm:top-[4.75rem] sm:max-h-[calc(100%-8rem)] sm:w-80 sm:rounded-2xl"
            onPointerDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}
            onWheel={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-line py-1 pl-4 pr-1">
                <h2 className="font-display text-lg font-semibold">Editar terreno</h2>
                <button onClick={() => setOpen(false)} className="h-11 w-11 text-xl text-stone-500 hover:text-ink" aria-label="Cerrar">✕</button>
            </div>

            <div className="space-y-4 overflow-y-auto p-3">
                {FIELDS.map((g) => (
                    <section key={g.title} className="space-y-2">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-bark">{g.title}</h3>
                        {g.items.map((f) => (
                            <label key={f.key} className="block text-sm">
                                <span className="text-stone-700">{f.label}</span>
                                <input inputMode="decimal"
                                    value={raw[f.key] ?? String(draft[f.key]).replace('.', ',')}
                                    onChange={(e) => setNum(f.key, e.target.value)}
                                    placeholder={f.hint}
                                    className="field" />
                            </label>
                        ))}
                    </section>
                ))}

                <section className="space-y-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-bark">Colores</h3>
                    <label className="flex items-center justify-between text-sm">Canteros
                        <input type="color" value={draft.bed_color} onChange={(e) => onChange({ ...draft, bed_color: e.target.value })} />
                    </label>
                    <label className="flex items-center justify-between text-sm">Cerco
                        <input type="color" value={draft.fence_color} onChange={(e) => onChange({ ...draft, fence_color: e.target.value })} />
                    </label>
                </section>
            </div>

            <div className="space-y-2 border-t p-3">
                {msg && <p className={`text-sm ${msg.ok ? 'text-emerald-700' : 'text-red-600'}`}>{msg.text}</p>}
                {dirty && !msg && <p className="text-xs text-amber-700">Cambios sin guardar (vista previa)</p>}
                <div className="flex gap-2">
                    <button onClick={save} disabled={pending || !dirty}
                        className="btn btn-primary flex-1">
                        {pending ? 'Guardando…' : 'Guardar'}
                    </button>
                    <button onClick={discard} disabled={pending || !dirty}
                        className="btn">Descartar</button>
                </div>
            </div>
        </aside>
    )
}