'use client'
import { useMemo, useOptimistic, useState, useTransition } from 'react'
import type {
    Batch, BatchFormValues, Plant, PlantCategory, PlantFormValues, Sel, TerrainConfig,
} from '@/types/map'
import { batchSlots, bedPointToTerrain, computeLayout, plantRadius } from '@/lib/map/layout'
import { fmtNum, toNum } from '@/lib/map/format'
import { setRemovedSlots } from '@/lib/map/batch-actions'
import { TerrainMap, type Draft } from './TerrainMap'
import { TerrainEditor } from './TerrainEditor'
import { PlantForm } from './PlantForm'
import { PlantDetail } from './PlantDetail'
import { BatchForm } from './BatchForm'
import { BatchDetail } from './BatchDetail'
import { CategoriesPanel } from './CategoriesPanel'

interface Props {
    config: TerrainConfig
    canEdit: boolean
    canManageMap: boolean
    plants: Plant[]
    batches: Batch[]
    categories: PlantCategory[]
}

const EMPTY_PLANT: PlantFormValues = {
    bed_code: 'C02', lateral: '0', along: '1',
    common_name: '', scientific_name: '', category_id: '', planted_at: '', tags: '', notes: '',
}
const EMPTY_BATCH: BatchFormValues = {
    bed_code: 'C02', lines: '1', quantity: '10', spacing: '0,33', line_gap: '0,4',
    lateral: '0', along: '0,5',
    name: '', scientific_name: '', category_id: '', planted_at: '', tags: '', notes: '',
}

const toggle = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v])
const stop = {
    onPointerDown: (e: React.PointerEvent) => e.stopPropagation(),
    onClick: (e: React.MouseEvent) => e.stopPropagation(),
}

export function MapView({ config, canEdit, canManageMap, plants, batches, categories }: Props) {
    // Borrador del terreno: se reinicia solo cuando cambia la config guardada
    const [draftCfg, setDraftCfg] = useState(config)
    const cfgKey = JSON.stringify(config)
    const [savedKey, setSavedKey] = useState(cfgKey)
    if (cfgKey !== savedKey) {
        setSavedKey(cfgKey)
        setDraftCfg(config)
    }

    const [selected, setSelected] = useState<Sel | null>(null)
    const [form, setForm] = useState<PlantFormValues | null>(null)
    const [bform, setBform] = useState<BatchFormValues | null>(null)
    const [catsOpen, setCatsOpen] = useState(false)
    const [removeMode, setRemoveMode] = useState(false)
    const [filterCats, setFilterCats] = useState<string[]>([])
    const [filterTags, setFilterTags] = useState<string[]>([])
    const [err, setErr] = useState<string | null>(null)
    const [filtersOpen, setFiltersOpen] = useState(false)

    // Quitar/restaurar plantas sueltas: se ve al instante y se guarda en segundo plano
    const [optBatches, setOptSlots] = useOptimistic(
        batches,
        (cur, u: { id: string; slots: number[] }) =>
            cur.map((b) => (b.id === u.id ? { ...b, removed_slots: u.slots } : b))
    )
    const [, startTransition] = useTransition()

    const layout = useMemo(() => computeLayout(draftCfg), [draftCfg])
    const bedMap = useMemo(() => new Map(layout.beds.map((b) => [b.code, b])), [layout])
    const selPlant = selected?.kind === 'plant' ? plants.find((p) => p.id === selected.id) ?? null : null
    const selBatch = selected?.kind === 'batch' ? optBatches.find((b) => b.id === selected.id) ?? null : null

    const closePanels = () => { setForm(null); setBform(null); setCatsOpen(false); setRemoveMode(false) }
    const select = (s: Sel | null) => { setSelected(s); setRemoveMode(false); if (s) setCatsOpen(false) }

    const startNewPlant = () => { closePanels(); setSelected(null); setForm(EMPTY_PLANT) }
    const startNewBatch = () => { closePanels(); setSelected(null); setBform(EMPTY_BATCH) }
    const startEditPlant = (p: Plant) => {
        closePanels()
        setForm({
            id: p.id, bed_code: p.bed_code,
            lateral: fmtNum(p.lateral_m), along: fmtNum(p.along_m),
            common_name: p.common_name, scientific_name: p.scientific_name ?? '',
            category_id: p.category_id ?? '', planted_at: p.planted_at ?? '',
            tags: p.tags.join(', '), notes: p.notes ?? '',
        })
    }
    const startEditBatch = (b: Batch) => {
        closePanels()
        setBform({
            id: b.id, bed_code: b.bed_code, lines: String(b.lines),
            quantity: String(b.quantity), spacing: fmtNum(b.spacing_m), line_gap: fmtNum(b.line_gap_m),
            lateral: fmtNum(b.lateral_m), along: fmtNum(b.along_start_m),
            name: b.name, scientific_name: b.scientific_name ?? '',
            category_id: b.category_id ?? '', planted_at: b.planted_at ?? '',
            tags: b.tags.join(', '), notes: b.notes ?? '',
        })
    }

    const toggleSlot = (batchId: string, slot: number) => {
        const b = optBatches.find((x) => x.id === batchId)
        if (!b) return
        const set = new Set(b.removed_slots)
        if (set.has(slot)) set.delete(slot)
        else set.add(slot)
        const slots = [...set]
        startTransition(async () => {
            setOptSlots({ id: batchId, slots })
            const res = await setRemovedSlots(batchId, slots)
            if (res.error) setErr(res.error)
        })
    }

    // Vista previa provisional (planta suelta o lote completo) a partir del formulario abierto
    const preview = useMemo(() => {
        const colorOf = (id: string) => categories.find((c) => c.id === id)?.color ?? '#6b7280'
        if (form) {
            const bed = bedMap.get(form.bed_code)
            const lat = toNum(form.lateral)
            const al = toNum(form.along)
            if (!bed || !Number.isFinite(lat) || !Number.isFinite(al)) return null
            return {
                draft: { bedCode: form.bed_code, lateral: lat, along: al } as Draft,
                points: [bedPointToTerrain(bed, lat, al)],
                r: plantRadius(), color: colorOf(form.category_id),
            }
        }
        if (bform) {
            const bed = bedMap.get(bform.bed_code)
            const lines = bform.lines === '2' ? 2 : 1
            const q = Math.floor(toNum(bform.quantity))
            const s = toNum(bform.spacing)
            const gapRaw = toNum(bform.line_gap)
            const lat = toNum(bform.lateral)
            const al = toNum(bform.along)
            if (!bed || !(q >= 1 && q <= 999) || !(s > 0) || !Number.isFinite(lat) || !Number.isFinite(al)) return null
            const gap = lines === 2 && Number.isFinite(gapRaw) ? gapRaw : 0
            const pts = batchSlots({ lines, quantity: q, spacing_m: s, line_gap_m: gap, lateral_m: lat, along_start_m: al })
                .map((sl) => bedPointToTerrain(bed, sl.lateral, sl.along))
            return {
                draft: { bedCode: bform.bed_code, lateral: lat, along: al } as Draft,
                points: pts, r: plantRadius(s), color: colorOf(bform.category_id),
            }
        }
        return null
    }, [form, bform, bedMap, categories])

    // Filtros por categoría y etiqueta: lo que no coincide se atenúa
    const allTags = useMemo(
        () => [...new Set([...plants.flatMap((p) => p.tags), ...batches.flatMap((b) => b.tags)])].sort(),
        [plants, batches]
    )
    const filtering = filterCats.length > 0 || filterTags.length > 0
    const dimmed = useMemo(() => {
        const s = new Set<string>()
        if (!filtering) return s
        const matches = (cat: string | null, tags: string[]) =>
            (filterCats.length === 0 || filterCats.includes(cat ?? '')) &&
            (filterTags.length === 0 || tags.some((t) => filterTags.includes(t)))
        plants.forEach((p) => { if (!matches(p.category_id, p.tags)) s.add(p.id) })
        batches.forEach((b) => { if (!matches(b.category_id, b.tags)) s.add(b.id) })
        return s
    }, [filtering, filterCats, filterTags, plants, batches])

    const panelOpen = !!form || !!bform || catsOpen

    return (
        <TerrainMap
            config={draftCfg}
            plants={plants}
            batches={optBatches}
            categories={categories}
            selected={panelOpen ? null : selected}
            onSelect={select}
            dimmed={dimmed}
            placing={!!form || !!bform}
            draft={preview?.draft ?? null}
            draftPoints={preview?.points ?? []}
            draftR={preview?.r ?? plantRadius()}
            draftColor={preview?.color ?? '#6b7280'}
            hiddenId={form?.id ?? bform?.id ?? null}
            removeMode={removeMode}
            onToggleSlot={toggleSlot}
            onDraftMove={(d) => {
                const patch = { bed_code: d.bedCode, lateral: fmtNum(d.lateral), along: fmtNum(d.along) }
                if (form) setForm({ ...form, ...patch })
                else if (bform) setBform({ ...bform, ...patch })
            }}
        >
            {canEdit && <TerrainEditor saved={config} draft={draftCfg} onChange={setDraftCfg} />}

            {/* Barra superior: una sola fila con scroll horizontal */}
            <div data-no-zoom {...stop}
                className="absolute left-2 right-14 top-7 z-10 flex touch-pan-x items-center gap-2 overflow-x-auto pb-1">
                <button onClick={() => setFiltersOpen((o) => !o)}
                    className={`min-h-10 shrink-0 whitespace-nowrap rounded-lg border bg-white px-3 text-sm text-stone-900 shadow ${filtering ? 'ring-2 ring-blue-500' : ''}`}>
                    ⚙ Filtros{filtering ? ` (${filterCats.length + filterTags.length})` : ''} {filtersOpen ? '▲' : '▼'}
                </button>
                {canManageMap && (
                    <>
                        <button onClick={startNewPlant}
                            className="min-h-10 shrink-0 whitespace-nowrap rounded-lg border bg-white px-3 text-sm text-stone-900 shadow">＋ Planta</button>
                        <button onClick={startNewBatch}
                            className="min-h-10 shrink-0 whitespace-nowrap rounded-lg border bg-white px-3 text-sm text-stone-900 shadow">＋ Lote</button>
                        <button onClick={() => { closePanels(); setSelected(null); setCatsOpen(true) }}
                            className="min-h-10 shrink-0 whitespace-nowrap rounded-lg border bg-white px-3 text-sm text-stone-900 shadow">🎨 Categorías</button>
                    </>
                )}
            </div>

            {/* Desplegable de filtros */}
            {filtersOpen && (
                <div data-no-zoom {...stop}
                    className="absolute left-2 top-[4.75rem] z-20 max-h-[55%] w-[min(20rem,calc(100%-4rem))] touch-pan-y space-y-3 overflow-y-auto rounded-xl border bg-white p-3 text-stone-900 shadow-lg">
                    <div className="flex items-center justify-between">
                        <b className="text-sm">Filtros</b>
                        <button onClick={() => setFiltersOpen(false)} className="h-8 w-8 text-stone-500">✕</button>
                    </div>

                    <section className="space-y-1.5">
                        <h3 className="text-xs font-semibold uppercase text-stone-500">Categorías</h3>
                        <div className="flex flex-wrap gap-1.5">
                            {categories.map((c) => (
                                <button key={c.id} onClick={() => setFilterCats(toggle(filterCats, c.id))}
                                    className={`flex min-h-9 items-center gap-1.5 rounded-full border bg-white px-3 text-sm ${filterCats.includes(c.id) ? 'ring-2 ring-blue-500' : ''}`}>
                                    <i className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: c.color }} />
                                    {c.name}
                                </button>
                            ))}
                        </div>
                    </section>

                    {allTags.length > 0 && (
                        <section className="space-y-1.5">
                            <h3 className="text-xs font-semibold uppercase text-stone-500">Etiquetas</h3>
                            <div className="flex flex-wrap gap-1.5">
                                {allTags.map((t) => (
                                    <button key={t} onClick={() => setFilterTags(toggle(filterTags, t))}
                                        className={`min-h-9 rounded-lg bg-stone-100 px-3 text-sm text-stone-700 ${filterTags.includes(t) ? 'ring-2 ring-blue-500' : ''}`}>
                                        #{t}
                                    </button>
                                ))}
                            </div>
                        </section>
                    )}

                    {filtering && (
                        <button onClick={() => { setFilterCats([]); setFilterTags([]) }}
                            className="min-h-10 w-full rounded-lg border text-sm">Limpiar filtros</button>
                    )}
                </div>
            )}

            {/* Panel derecho (uno a la vez) */}
            {form ? (
                <PlantForm values={form} onChange={setForm} onClose={() => setForm(null)}
                    onSaved={(id) => { setForm(null); setSelected({ kind: 'plant', id }) }}
                    beds={layout.beds} categories={categories} />
            ) : bform ? (
                <BatchForm values={bform} onChange={setBform} onClose={() => setBform(null)}
                    onSaved={(id) => { setBform(null); setSelected({ kind: 'batch', id }) }}
                    beds={layout.beds} categories={categories} />
            ) : catsOpen ? (
                <CategoriesPanel categories={categories} onClose={() => setCatsOpen(false)} />
            ) : selPlant ? (
                <PlantDetail plant={selPlant} category={categories.find((c) => c.id === selPlant.category_id)}
                    canManage={canManageMap} onEdit={() => startEditPlant(selPlant)} onClose={() => select(null)} />
            ) : selBatch ? (
                <BatchDetail batch={selBatch} category={categories.find((c) => c.id === selBatch.category_id)}
                    canManage={canManageMap} removeMode={removeMode}
                    onToggleRemove={() => setRemoveMode((m) => !m)}
                    onEdit={() => startEditBatch(selBatch)} onClose={() => select(null)} />
            ) : null}

            {err && (
                <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-3 rounded bg-red-600 px-3 py-1.5 text-sm text-white" {...stop}>
                    {err}
                    <button onClick={() => setErr(null)}>✕</button>
                </div>
            )}
        </TerrainMap>
    )
}