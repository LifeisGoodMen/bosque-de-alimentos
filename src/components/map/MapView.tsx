'use client'
import { useMemo, useState } from 'react'
import type { Plant, PlantCategory, PlantFormValues, TerrainConfig } from '@/types/map'
import { computeLayout } from '@/lib/map/layout'
import { fmtNum, toNum } from '@/lib/map/format'
import { TerrainMap, type Draft } from './TerrainMap'
import { TerrainEditor } from './TerrainEditor'
import { PlantForm } from './PlantForm'
import { PlantDetail } from './PlantDetail'
import { CategoriesPanel } from './CategoriesPanel'

interface Props {
    config: TerrainConfig
    canEdit: boolean
    canManageMap: boolean
    plants: Plant[]
    categories: PlantCategory[]
}

const EMPTY_FORM: PlantFormValues = {
    bed_code: 'C02', lateral: '0', along: '1',
    common_name: '', scientific_name: '', category_id: '', planted_at: '', tags: '', notes: '',
}

export function MapView({ config, canEdit, canManageMap, plants, categories }: Props) {
    // Borrador del terreno: se reinicia solo cuando cambia la config guardada
    const [draftCfg, setDraftCfg] = useState(config)
    const cfgKey = JSON.stringify(config)
    const [savedKey, setSavedKey] = useState(cfgKey)
    if (cfgKey !== savedKey) {
        setSavedKey(cfgKey)
        setDraftCfg(config)
    }

    const [selectedId, setSelectedId] = useState<string | null>(null)
    const [form, setForm] = useState<PlantFormValues | null>(null)
    const [catsOpen, setCatsOpen] = useState(false)

    const layout = useMemo(() => computeLayout(draftCfg), [draftCfg])
    const selected = plants.find((p) => p.id === selectedId) ?? null

    const lateral = form ? toNum(form.lateral) : NaN
    const along = form ? toNum(form.along) : NaN
    const draft: Draft | null =
        form && Number.isFinite(lateral) && Number.isFinite(along)
            ? { bedCode: form.bed_code, lateral, along }
            : null
    const draftColor = categories.find((c) => c.id === form?.category_id)?.color ?? '#6b7280'

    const startNew = () => { setCatsOpen(false); setSelectedId(null); setForm(EMPTY_FORM) }
    const startEdit = (p: Plant) => {
        setCatsOpen(false)
        setForm({
            id: p.id, bed_code: p.bed_code,
            lateral: fmtNum(p.lateral_m), along: fmtNum(p.along_m),
            common_name: p.common_name, scientific_name: p.scientific_name ?? '',
            category_id: p.category_id ?? '', planted_at: p.planted_at ?? '',
            tags: p.tags.join(', '), notes: p.notes ?? '',
        })
    }

    const stop = { onPointerDown: (e: React.PointerEvent) => e.stopPropagation(), onClick: (e: React.MouseEvent) => e.stopPropagation() }

    return (
        <TerrainMap
            config={draftCfg}
            plants={plants}
            categories={categories}
            selectedPlantId={form ? null : selectedId}
            onSelectPlant={(id) => { setSelectedId(id); if (id) setCatsOpen(false) }}
            placing={!!form}
            draft={draft}
            draftColor={draftColor}
            hiddenPlantId={form?.id ?? null}
            onDraftMove={(d) =>
                setForm((f) => (f ? { ...f, bed_code: d.bedCode, lateral: fmtNum(d.lateral), along: fmtNum(d.along) } : f))
            }
        >
            {canEdit && <TerrainEditor saved={config} draft={draftCfg} onChange={setDraftCfg} />}

            {/* Barra superior: acciones + leyenda de categorías */}
            <div className="absolute left-1/2 top-2 z-10 flex max-w-[55%] -translate-x-1/2 flex-wrap items-center justify-center gap-2" {...stop}>
                {canManageMap && (
                    <>
                        <button onClick={startNew} className="rounded-lg border bg-white px-3 py-1.5 text-sm shadow">＋ Planta</button>
                        <button onClick={() => { setForm(null); setSelectedId(null); setCatsOpen((o) => !o) }}
                            className="rounded-lg border bg-white px-3 py-1.5 text-sm shadow">🎨 Categorías</button>
                    </>
                )}
                {categories.map((c) => (
                    <span key={c.id} className="flex items-center gap-1 rounded-full border bg-white/90 px-2 py-0.5 text-xs text-stone-800">
                        <i className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: c.color }} />
                        {c.name}
                    </span>
                ))}
            </div>

            {/* Panel derecho (uno a la vez) */}
            {form ? (
                <PlantForm
                    values={form}
                    onChange={setForm}
                    onClose={() => setForm(null)}
                    onSaved={(id) => { setForm(null); setSelectedId(id) }}
                    beds={layout.beds}
                    categories={categories}
                />
            ) : catsOpen ? (
                <CategoriesPanel categories={categories} onClose={() => setCatsOpen(false)} />
            ) : selected ? (
                <PlantDetail
                    plant={selected}
                    category={categories.find((c) => c.id === selected.category_id)}
                    canManage={canManageMap}
                    onEdit={() => startEdit(selected)}
                    onClose={() => setSelectedId(null)}
                />
            ) : null}
        </TerrainMap>
    )
}