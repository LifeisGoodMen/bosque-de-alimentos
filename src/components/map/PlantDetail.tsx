'use client'
import { useState, useTransition } from 'react'
import { deletePlant } from '@/lib/map/plant-actions'
import { bedLabel } from '@/lib/map/layout'
import { fmtDate, fmtNum } from '@/lib/map/format'
import type { Plant, PlantCategory } from '@/types/map'
import { Panel } from './Panel'

const signed = (n: number) => `${n > 0 ? '+' : ''}${fmtNum(n)} m`

interface Props {
    plant: Plant
    category: PlantCategory | undefined
    canManage: boolean
    onEdit: () => void
    onClose: () => void
}

export function PlantDetail({ plant, category, canManage, onEdit, onClose }: Props) {
    const [pending, start] = useTransition()
    const [error, setError] = useState<string | null>(null)

    const remove = () => {
        if (!confirm(`¿Eliminar "${plant.common_name}"?`)) return
        start(async () => {
            const res = await deletePlant(plant.id)
            if (res.error) setError(res.error)
            else onClose()
        })
    }

    return (
        <Panel
            title="Planta"
            onClose={onClose}
            footer={
                canManage ? (
                    <>
                        {error && <p className="text-sm text-red-600">{error}</p>}
                        <div className="flex gap-2">
                            <button onClick={onEdit} disabled={pending} className="btn flex-1">Editar / mover</button>
                            <button onClick={remove} disabled={pending} className="btn btn-danger">
                                Eliminar
                            </button>
                        </div>
                    </>
                ) : undefined
            }
        >
            <div>
                <div className="font-display text-xl font-semibold leading-tight text-forest">{plant.common_name}</div>
                {plant.scientific_name && <div className="italic text-stone-600">{plant.scientific_name}</div>}
            </div>

            {category && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper px-2.5 py-0.5 text-xs font-semibold">
                    <i className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: category.color }} />
                    {category.name}
                </span>
            )}

            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
                <dt className="text-stone-500">Ubicación</dt><dd>{bedLabel(plant.bed_code)}</dd>
                <dt className="text-stone-500">Lateral</dt><dd>{signed(plant.lateral_m)}</dd>
                <dt className="text-stone-500">A lo largo</dt><dd>{fmtNum(plant.along_m)} m</dd>
                {plant.planted_at && (<><dt className="text-stone-500">Plantada</dt><dd>{fmtDate(plant.planted_at)}</dd></>)}
            </dl>

            {plant.tags.length > 0 && (
                <div className="flex flex-wrap gap-1">
                    {plant.tags.map((t) => (
                        <span key={t} className="rounded-md bg-straw-2/60 px-2 py-0.5 text-xs font-medium text-bark">#{t}</span>
                    ))}
                </div>
            )}

            {plant.notes && <p className="whitespace-pre-wrap text-sm text-stone-700">{plant.notes}</p>}
        </Panel>
    )
}