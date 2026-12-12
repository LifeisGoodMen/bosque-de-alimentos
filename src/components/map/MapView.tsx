'use client'
import { useMemo, useOptimistic, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import type {
    Batch, BatchFormValues, Plant, PlantCategory, PlantFormValues, Sel, Species, TerrainConfig,
} from '@/types/map'
import type { PinFormValues, Task, TaskAccess } from '@/types/tasks'
import { batchSlots, bedPointToTerrain, computeLayout, plantRadius } from '@/lib/map/layout'
import { fmtNum, toNum } from '@/lib/map/format'
import { setRemovedSlots } from '@/lib/map/batch-actions'
import { allTagsOf } from '@/lib/map/species'
import { STATUS_META } from '@/lib/tasks/status'
import { TerrainMap, type Draft, type PinMark } from './TerrainMap'
import { TerrainEditor } from './TerrainEditor'
import { PlantForm } from './PlantForm'
import { PlantDetail } from './PlantDetail'
import { BatchForm } from './BatchForm'
import { BatchDetail } from './BatchDetail'
import { CategoriesPanel } from './CategoriesPanel'
import { FilterPanel } from './FilterPanel'
import { SpeciesPanel } from './SpeciesPanel'
import { PinDetail } from './PinDetail'
import { PinPlacePanel } from './PinPlacePanel'

interface Props {
    config: TerrainConfig
    canEdit: boolean
    canManageMap: boolean
    plants: Plant[]
    batches: Batch[]
    categories: PlantCategory[]
    species: Species[]
    tasks: Task[]            // tareas no terminadas (vacío si no hay permiso)
    access: TaskAccess
    userId: string
    focusId: string | null   // ?tarea=  → centrar y abrir el pin
    placeId: string | null   // ?ubicar= → modo "colocar pin"
}

const EMPTY_PLANT: PlantFormValues = {
    bed_code: 'C02', lateral: '0', along: '1',
    species_id: '', planted_at: '', notes: '',
}
const EMPTY_BATCH: BatchFormValues = {
    bed_code: 'C02', lines: '1', quantity: '10', spacing: '0,33', line_gap: '0,4',
    lateral: '0', along: '0,5',
    species_id: '', planted_at: '', notes: '', mode: 'auto',
}

const toggle = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v])
const stop = {
    onPointerDown: (e: React.PointerEvent) => e.stopPropagation(),
    onClick: (e: React.MouseEvent) => e.stopPropagation(),
}
const tbtn = 'min-h-11 shrink-0 whitespace-nowrap rounded-xl border border-line bg-ivory px-3.5 text-sm font-semibold text-ink shadow-sm hover:border-forest'

export function MapView({
    config, canEdit, canManageMap, plants, batches, categories, species, tasks, access, userId, focusId, placeId,
}: Props) {
    const router = useRouter()

    // Borrador del terreno: se reinicia solo cuando cambia la config guardada
    const [draftCfg, setDraftCfg] = useState(config)
    const cfgKey = JSON.stringify(config)
    const [savedKey, setSavedKey] = useState(cfgKey)
    if (cfgKey !== savedKey) {
        setSavedKey(cfgKey)
        setDraftCfg(config)
    }

    // Estado inicial según la URL: ?tarea= selecciona el pin, ?ubicar= abre el modo colocar pin
    const [selected, setSelected] = useState<Sel | null>(() =>
        focusId && tasks.some((t) => t.id === focusId && t.pin) ? { kind: 'pin', id: focusId } : null
    )
    const [pinForm, setPinForm] = useState<PinFormValues | null>(() => {
        const t = access.manage && placeId ? tasks.find((x) => x.id === placeId) : undefined
        if (!t) return null
        return t.pin
            ? { taskId: t.id, x: fmtNum(t.pin.x_m), y: fmtNum(t.pin.y_m) }
            : { taskId: t.id, x: '', y: '' }
    })
    const [form, setForm] = useState<PlantFormValues | null>(null)
    const [bform, setBform] = useState<BatchFormValues | null>(null)
    const [catsOpen, setCatsOpen] = useState(false)
    const [speciesOpen, setSpeciesOpen] = useState(false)
    const [removeMode, setRemoveMode] = useState(false)
    const [filtersOpen, setFiltersOpen] = useState(false)
    const [menuOpen, setMenuOpen] = useState(false)
    const [terrainOpen, setTerrainOpen] = useState(false)
    const [filterCats, setFilterCats] = useState<string[]>([])
    const [filterTags, setFilterTags] = useState<string[]>([])
    const [err, setErr] = useState<string | null>(null)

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
    const selPin = selected?.kind === 'pin' ? tasks.find((t) => t.id === selected.id && t.pin) ?? null : null

    // Pines: solo de tareas no terminadas que tienen ubicación
    const pins: PinMark[] = useMemo(
        () => tasks.filter((t) => t.pin).map((t) => ({
            taskId: t.id, x_m: t.pin!.x_m, y_m: t.pin!.y_m,
            color: STATUS_META[t.status].dot, star: t.is_priority,
        })),
        [tasks]
    )

    const closePanels = () => {
        setForm(null); setBform(null); setPinForm(null); setCatsOpen(false); setSpeciesOpen(false); setRemoveMode(false); setTerrainOpen(false)
    }
    const select = (s: Sel | null) => { setSelected(s); setRemoveMode(false); if (s) { setCatsOpen(false); setSpeciesOpen(false) } }

    const startNewPlant = () => { closePanels(); setSelected(null); setForm(EMPTY_PLANT) }
    const startNewBatch = () => { closePanels(); setSelected(null); setBform(EMPTY_BATCH) }
    const startEditPlant = (p: Plant) => {
        closePanels()
        setForm({
            id: p.id, bed_code: p.bed_code,
            lateral: fmtNum(p.lateral_m), along: fmtNum(p.along_m),
            species_id: p.species_id, planted_at: p.planted_at ?? '', notes: p.notes ?? '',
        })
    }
    const startEditBatch = (b: Batch) => {
        closePanels()
        setBform({
            id: b.id, bed_code: b.bed_code, lines: String(b.lines),
            quantity: String(b.quantity), spacing: fmtNum(b.spacing_m), line_gap: fmtNum(b.line_gap_m),
            lateral: fmtNum(b.lateral_m), along: fmtNum(b.along_start_m),
            species_id: b.species_id, planted_at: b.planted_at ?? '', notes: b.notes ?? '', mode: 'lote',
        })
    }
    const startMovePin = (t: Task) => {
        if (!t.pin) return
        closePanels()
        setSelected(null)
        setPinForm({ taskId: t.id, x: fmtNum(t.pin.x_m), y: fmtNum(t.pin.y_m) })
    }

    // Acciones de gestión: Filtros queda siempre visible; estas van al menú si hay más de una
    const manageActions: { key: string; label: string; onClick: () => void }[] = [
        ...(canManageMap ? [
            { key: 'plant', label: '＋ Planta', onClick: startNewPlant },
            { key: 'batch', label: '＋ Línea / lote', onClick: startNewBatch },
            { key: 'species', label: '🌿 Especies', onClick: () => { closePanels(); setSelected(null); setSpeciesOpen(true) } },
            { key: 'cats', label: '🗂 Categorías', onClick: () => { closePanels(); setSelected(null); setCatsOpen(true) } },
        ] : []),
        ...(canEdit ? [
            { key: 'terrain', label: '⚙ Terreno', onClick: () => { closePanels(); setSelected(null); setTerrainOpen(true) } },
        ] : []),
    ]

    // Al terminar de ubicar, se limpia el ?ubicar= de la URL para que un refresh no lo reabra
    const finishPlacing = () => {
        setPinForm(null)
        if (placeId) router.replace('/mapa', { scroll: false })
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

    // Vista previa provisional (planta, lote o pin) a partir del formulario abierto
    const preview = useMemo(() => {
        const colorOf = (id: string) => species.find((sp) => sp.id === id)?.color ?? 'var(--muted)'
        if (form) {
            const bed = bedMap.get(form.bed_code)
            const lat = toNum(form.lateral)
            const al = toNum(form.along)
            if (!bed || !Number.isFinite(lat) || !Number.isFinite(al)) return null
            return {
                draft: { bedCode: form.bed_code, lateral: lat, along: al } as Draft,
                points: [bedPointToTerrain(bed, lat, al)],
                r: plantRadius() * 1.6, color: colorOf(form.species_id),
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
                points: pts, r: plantRadius(s) * 1.2, color: colorOf(bform.species_id),
            }
        }
        return null
    }, [form, bform, bedMap, species])

    // Pin provisional de la tarea: metros desde la puerta
    const pinDraft = useMemo(() => {
        if (!pinForm) return null
        const x = toNum(pinForm.x)
        const y = toNum(pinForm.y)
        return Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null
    }, [pinForm])

    // Filtros por categoría y etiqueta: lo que no coincide se atenúa
    const allTags = useMemo(() => allTagsOf(species), [species])
    const speciesById = useMemo(() => new Map(species.map((sp) => [sp.id, sp])), [species])
    const filtering = filterCats.length > 0 || filterTags.length > 0
    const dimmed = useMemo(() => {
        const s = new Set<string>()
        if (!filtering) return s
        const matches = (speciesId: string) => {
            const sp = speciesById.get(speciesId)
            return (filterCats.length === 0 || filterCats.includes(sp?.category_id ?? '')) &&
                (filterTags.length === 0 || (sp?.tags ?? []).some((t) => filterTags.includes(t)))
        }
        plants.forEach((p) => { if (!matches(p.species_id)) s.add(p.id) })
        batches.forEach((b) => { if (!matches(b.species_id)) s.add(b.id) })
        return s
    }, [filtering, filterCats, filterTags, plants, batches, speciesById])

    // Cuántas plantas tiene cada especie (para el catálogo)
    const counts = useMemo(() => {
        const c: Record<string, number> = {}
        plants.forEach((p) => { c[p.species_id] = (c[p.species_id] ?? 0) + 1 })
        batches.forEach((b) => { c[b.species_id] = (c[b.species_id] ?? 0) + b.quantity * b.lines - b.removed_slots.length })
        return c
    }, [plants, batches])

    const panelOpen = !!form || !!bform || !!pinForm || catsOpen || speciesOpen
    const placingTask = pinForm ? tasks.find((t) => t.id === pinForm.taskId) : undefined

    return (
        <TerrainMap
            config={draftCfg}
            plants={plants}
            batches={optBatches}
            pins={pins}
            species={species}
            selected={panelOpen ? null : selected}
            onSelect={select}
            dimmed={dimmed}
            placing={!!form || !!bform}
            placingPin={!!pinForm}
            pinDraft={pinDraft}
            onPinMove={(x, y) => setPinForm((f) => (f ? { ...f, x: fmtNum(x), y: fmtNum(y) } : f))}
            draft={preview?.draft ?? null}
            draftPoints={preview?.points ?? []}
            draftR={preview?.r ?? plantRadius()}
            draftColor={preview?.color ?? 'var(--muted)'}
            hiddenId={form?.id ?? bform?.id ?? null}
            hiddenPinId={pinForm?.taskId ?? null}
            focusTaskId={focusId ?? placeId}
            removeMode={removeMode}
            onToggleSlot={toggleSlot}
            onDraftMove={(d) => {
                const patch = { bed_code: d.bedCode, lateral: fmtNum(d.lateral), along: fmtNum(d.along) }
                if (form) setForm({ ...form, ...patch })
                else if (bform) setBform({ ...bform, ...patch })
            }}
        >
            {canEdit && terrainOpen && (
                <TerrainEditor saved={config} draft={draftCfg} onChange={setDraftCfg} onClose={() => setTerrainOpen(false)} />
            )}

            {/* Barra superior: Filtros siempre visible; el resto en un menú si hay más de una acción */}
            <div data-no-zoom {...stop}
                className="absolute inset-x-2 top-7 z-10 flex items-center gap-2">
                <button onClick={() => { setFiltersOpen((o) => !o); setMenuOpen(false) }}
                    className={`${tbtn} ${filtering ? 'ring-2 ring-river' : ''}`}>
                    ⚙ Filtros{filtering ? ` (${filterCats.length + filterTags.length})` : ''} {filtersOpen ? '▲' : '▼'}
                </button>
                {manageActions.length === 1 && (
                    <button onClick={manageActions[0].onClick} className={tbtn}>{manageActions[0].label}</button>
                )}
                {manageActions.length > 1 && (
                    <button onClick={() => { setMenuOpen((o) => !o); setFiltersOpen(false) }} className={tbtn} aria-expanded={menuOpen}>
                        ☰ Menú {menuOpen ? '▲' : '▼'}
                    </button>
                )}
            </div>

            {/* Menú desplegable de acciones de gestión */}
            {menuOpen && manageActions.length > 1 && (
                <>
                    <div data-no-zoom {...stop} className="absolute inset-0 z-20" onClick={() => setMenuOpen(false)} />
                    <div data-no-zoom {...stop}
                        className="absolute left-2 top-[4.75rem] z-30 w-56 overflow-hidden rounded-2xl border border-line bg-ivory p-1.5 text-ink shadow-xl">
                        {manageActions.map((a) => (
                            <button key={a.key} onClick={() => { setMenuOpen(false); a.onClick() }}
                                className="flex min-h-11 w-full items-center rounded-xl px-3 text-left text-sm font-semibold hover:bg-paper">
                                {a.label}
                            </button>
                        ))}
                    </div>
                </>
            )}

            {/* Filtros: acordeón + buscador */}
            {filtersOpen && (
                <FilterPanel
                    categories={categories} allTags={allTags}
                    filterCats={filterCats} filterTags={filterTags}
                    onToggleCat={(id) => setFilterCats(toggle(filterCats, id))}
                    onToggleTag={(t) => setFilterTags(toggle(filterTags, t))}
                    onClear={() => { setFilterCats([]); setFilterTags([]) }}
                    onClose={() => setFiltersOpen(false)}
                />
            )}

            {/* Panel inferior en el teléfono / lateral en computadora (uno a la vez) */}
            {form ? (
                <PlantForm values={form} onChange={setForm} onClose={() => setForm(null)}
                    onSaved={(id) => { setForm(null); setSelected({ kind: 'plant', id }) }}
                    beds={layout.beds} categories={categories} species={species} allTags={allTags} />
            ) : bform ? (
                <BatchForm values={bform} onChange={setBform} onClose={() => setBform(null)}
                    onSaved={(id) => { setBform(null); if (id) setSelected({ kind: 'batch', id }) }}
                    beds={layout.beds} categories={categories} species={species} allTags={allTags} />
            ) : pinForm ? (
                <PinPlacePanel title={placingTask?.title ?? 'Tarea'} values={pinForm}
                    onClose={finishPlacing}
                    onSaved={(id) => { finishPlacing(); setSelected({ kind: 'pin', id }) }} />
            ) : speciesOpen ? (
                <SpeciesPanel species={species} categories={categories} counts={counts} onClose={() => setSpeciesOpen(false)} />
            ) : catsOpen ? (
                <CategoriesPanel categories={categories} onClose={() => setCatsOpen(false)} />
            ) : selPlant ? (
                <PlantDetail plant={selPlant} species={speciesById.get(selPlant.species_id)}
                    category={categories.find((c) => c.id === speciesById.get(selPlant.species_id)?.category_id)}
                    canManage={canManageMap} onEdit={() => startEditPlant(selPlant)} onClose={() => select(null)} />
            ) : selBatch ? (
                <BatchDetail batch={selBatch} species={speciesById.get(selBatch.species_id)}
                    category={categories.find((c) => c.id === speciesById.get(selBatch.species_id)?.category_id)}
                    canManage={canManageMap} removeMode={removeMode}
                    onToggleRemove={() => setRemoveMode((m) => !m)}
                    onEdit={() => startEditBatch(selBatch)} onClose={() => select(null)} />
            ) : selPin ? (
                <PinDetail task={selPin} canManage={access.manage} canExecute={access.execute} userId={userId}
                    onMove={() => startMovePin(selPin)} onClose={() => select(null)} />
            ) : null}

            {err && (
                <div className="absolute left-1/2 top-16 z-20 flex -translate-x-1/2 items-center gap-3 rounded bg-red-600 px-3 py-1.5 text-sm text-white" {...stop}>
                    {err}
                    <button onClick={() => setErr(null)}>✕</button>
                </div>
            )}
        </TerrainMap>
    )
}