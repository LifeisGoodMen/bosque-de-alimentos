'use client'
import Link from 'next/link'
import { useState, useTransition } from 'react'
import { saveTaskPin } from '@/lib/tasks/actions'
import { bedLabel } from '@/lib/map/layout'
import { toNum } from '@/lib/map/format'
import type { PinFormValues } from '@/types/tasks'
import { Panel } from './Panel'

interface Props {
    title: string
    values: PinFormValues
    onClose: () => void
    onSaved: (taskId: string) => void
}

export function PinPlacePanel({ title, values, onClose, onSaved }: Props) {
    const [pending, start] = useTransition()
    const [error, setError] = useState<string | null>(null)
    const placed = values.bed_code !== ''

    const confirmPin = () =>
        start(async () => {
            const res = await saveTaskPin(values.taskId, values.bed_code, toNum(values.lateral), toNum(values.along))
            if (res.ok) onSaved(values.taskId)
            else setError(res.error ?? 'Error')
        })

    return (
        <Panel
            title="Ubicar pin"
            onClose={onClose}
            footer={
                <>
                    {error && <p className="text-sm text-red-600">{error}</p>}
                    <div className="flex gap-2">
                        <button onClick={confirmPin} disabled={pending || !placed}
                            className="min-h-11 flex-1 rounded-lg bg-emerald-700 text-base font-medium text-white disabled:opacity-40">
                            {pending ? 'Guardando…' : 'Confirmar'}
                        </button>
                        <button onClick={onClose} disabled={pending} className="min-h-11 rounded-lg border px-4 text-base">Cancelar</button>
                    </div>
                </>
            }
        >
            <p className="font-medium">{title}</p>
            <p className="rounded bg-amber-50 p-2 text-sm text-amber-800">
                {placed
                    ? 'Arrastrá el pin o tocá otro punto del mapa. Hasta confirmar, no queda guardado.'
                    : 'Tocá un cantero del mapa para colocar el pin.'}
            </p>
            {placed && (
                <p className="text-sm text-stone-600">
                    {bedLabel(values.bed_code)} · lateral {values.lateral} m · a lo largo {values.along} m
                </p>
            )}
            <Link href={`/tareas?tarea=${values.taskId}`} className="block text-sm text-emerald-800 underline">
                ← Volver a Tareas
            </Link>
        </Panel>
    )
}