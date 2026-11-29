'use client'
import { useState, useTransition } from 'react'
import { deleteBatch, setRemovedSlots } from '@/lib/map/batch-actions'
import { batchBounds, bedLabel } from '@/lib/map/layout'
import { fmtDate, fmtNum } from '@/lib/map/format'
import type { Batch, PlantCategory } from '@/types/map'
import { Panel } from './Panel'

const signed = (n: number) => `${n > 0 ? '+' : ''}${fmtNum(n)} m`

interface Props {
    batch: Batch
    category: PlantCategory | undefined
    canManage: boolean
    removeMode: boolean
    onToggleRemove: () => void
    onEdit: () => void
    onClose: () => void
}

export function BatchDetail({ batch, category, canManage, removeMode, onToggleRemove, onEdit, onClose }: Props) {
    const [pending, start] = useTransition()
    const [error, setError] = useState<string | null>(null)

    const total = batch.quantity * batch.lines
    const removed = batch.removed_slots.length
    const b = batchBounds(batch)

    const restoreAll = () =>
        start(async () => {
            const res = await setRemovedSlots(batch.id, [])
            if (res.error) setError(res.error)
        })

    const empty = () => {
        if (!confirm(`¿Vaciar el lote "${batch.name}"? Se eliminan las ${total - removed} plantas del mapa.`)) return
        start(async () => {
            const res = await deleteBatch(batch.id)
            if (res.error) setError(res.error)
            else onClose()
        })
    }

    return (
        <Panel
            title="Lote"
            onClose={onClose}
            footer={
                canManage ? (
                    <>
                        {error && <p className="text-sm text-red-600">{error}</p>}
                        <div className="flex gap-2">
                            <button onClick={onEdit} disabled={pending} className="flex-1 rounded border py-1.5">Editar / mover</button>
                            <button onClick={empty} disabled={pending}
                                className="rounded border border-red-300 px-3 py-1.5 text-red-600">Vaciar lote</button>
                        </div>
                    </>
                ) : undefined
            }
        >
            <div>
                <div className="text-lg font-semibold leading-tight">{batch.name}</div>
                {batch.scientific_name && <div className="italic text-stone-600">{batch.scientific_name}</div>}
            </div>

            {category && (
                <span className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs">
                    <i className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: category.color }} />
                    {category.name}
                </span>
            )}

            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
                <dt className="text-stone-500">Plantas</dt>
                <dd><b>{total - removed}</b> de {total}{removed > 0 && ` (${removed} quitadas)`}</dd>
                <dt className="text-stone-500">Líneas</dt>
                <dd>{batch.lines} × {batch.quantity} cada {fmtNum(batch.spacing_m)} m</dd>
                {batch.lines === 2 && (<><dt className="text-stone-500">Entre líneas</dt><dd>{fmtNum(batch.line_gap_m)} m</dd></>)}
                <dt className="text-stone-500">Ubicación</dt><dd>{bedLabel(batch.bed_code)}</dd>
                <dt className="text-stone-500">Tramo</dt><dd>de {fmtNum(b.alongMin)} a {fmtNum(b.alongMax)} m</dd>
                <dt className="text-stone-500">Lateral</dt><dd>{signed(batch.lateral_m)}</dd>
                {batch.planted_at && (<><dt className="text-stone-500">Plantado</dt><dd>{fmtDate(batch.planted_at)}</dd></>)}
            </dl>

            {batch.tags.length > 0 && (
                <div className="flex flex-wrap gap-1">
                    {batch.tags.map((t) => (
                        <span key={t} className="rounded bg-stone-100 px-1.5 py-0.5 text-xs text-stone-700">#{t}</span>
                    ))}
                </div>
            )}
            {batch.notes && <p className="whitespace-pre-wrap text-sm text-stone-700">{batch.notes}</p>}

            {canManage && (
                <section className="space-y-2 rounded border bg-stone-50 p-2">
                    <button onClick={onToggleRemove}
                        className={`w-full rounded border py-1.5 text-sm ${removeMode ? 'border-amber-500 bg-amber-100 font-medium' : 'bg-white'}`}>
                        {removeMode ? '✔ Terminar de quitar plantas' : 'Quitar plantas sueltas'}
                    </button>
                    {removeMode && (
                        <p className="text-xs text-amber-800">
                            Tocá una planta en el mapa para quitarla. Tocá el círculo punteado para volver a ponerla.
                        </p>
                    )}
                    {removed > 0 && (
                        <button onClick={restoreAll} disabled={pending} className="w-full text-sm text-stone-600 underline">
                            Restaurar las {removed} quitadas
                        </button>
                    )}
                </section>
            )}
        </Panel>
    )
}