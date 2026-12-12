'use client'
import { useState, useTransition } from 'react'
import { deletePlant, replantPlant } from '@/lib/map/plant-actions'
import { bedLabel } from '@/lib/map/layout'
import { fmtDate, fmtNum } from '@/lib/map/format'
import { todayLocal } from '@/lib/tasks/status'
import type { Plant, PlantCategory, Species } from '@/types/map'
import { Panel } from './Panel'
import { SpeciesInfo } from './SpeciesInfo'

const signed = (n: number) => `${n > 0 ? '+' : ''}${fmtNum(n)} m`

interface Props {
    plant: Plant
    species: Species | undefined
    category: PlantCategory | undefined
    canManage: boolean
    onEdit: () => void
    onClose: () => void
}

export function PlantDetail({ plant, species, category, canManage, onEdit, onClose }: Props) {
    const [pending, start] = useTransition()
    const [error, setError] = useState<string | null>(null)
    const name = species?.name ?? 'esta planta'

    const remove = () => {
        if (!confirm(`¿Eliminar "${name}" de este lugar?`)) return
        start(async () => {
            const res = await deletePlant(plant.id)
            if (res.error) setError(res.error)
            else onClose()
        })
    }

    // Replantar: sigue en el mismo lugar, con la fecha de plantado de hoy
    const replant = () => {
        if (!confirm(`¿Replantar "${name}" hoy? Se actualiza la fecha de plantado de esta planta.`)) return
        start(async () => {
            const res = await replantPlant(plant.id, todayLocal())
            setError(res.error ?? null)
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
                            <button onClick={replant} disabled={pending} className="btn flex-1">🌱 Replantar</button>
                        </div>
                        <button onClick={remove} disabled={pending} className="btn btn-danger w-full">Eliminar</button>
                    </>
                ) : undefined
            }
        >
            <SpeciesInfo species={species} category={category} />

            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
                <dt className="text-stone-500">Ubicación</dt><dd>{bedLabel(plant.bed_code)}</dd>
                <dt className="text-stone-500">Plantada</dt>
                <dd>{plant.planted_at ? fmtDate(plant.planted_at) : 'sin fecha'}</dd>
                {canManage && (
                    <>
                        <dt className="text-stone-500">Lateral</dt><dd>{signed(plant.lateral_m)}</dd>
                        <dt className="text-stone-500">A lo largo</dt><dd>{fmtNum(plant.along_m)} m</dd>
                    </>
                )}
            </dl>

            {plant.notes && <p className="whitespace-pre-wrap rounded-lg bg-paper p-2.5 text-sm text-stone-700">{plant.notes}</p>}
        </Panel>
    )
}
