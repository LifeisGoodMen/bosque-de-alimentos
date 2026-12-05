'use client'
import Link from 'next/link'
import { useState, useTransition } from 'react'
import { saveTaskPin } from '@/lib/tasks/actions'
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
    const placed = values.x !== '' && values.y !== ''

    const confirmPin = () =>
        start(async () => {
            const res = await saveTaskPin(values.taskId, toNum(values.x), toNum(values.y))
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
                            className="btn btn-primary flex-1">
                            {pending ? 'Guardando…' : 'Confirmar'}
                        </button>
                        <button onClick={onClose} disabled={pending} className="btn">Cancelar</button>
                    </div>
                </>
            }
        >
            <p className="font-medium">{title}</p>
            <p className="rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-sm text-amber-800">
                {placed
                    ? 'Arrastrá el pin o tocá otro punto del mapa. Hasta confirmar, no queda guardado.'
                    : 'Tocá cualquier punto del mapa para colocar el pin (también fuera del cerco).'}
            </p>
            {placed && (
                <p className="text-sm text-stone-600">
                    A {Math.abs(toNum(values.x))} m a la {toNum(values.x) >= 0 ? 'derecha' : 'izquierda'} de la puerta
                    y {Math.abs(toNum(values.y))} m {toNum(values.y) >= 0 ? 'hacia el fondo' : 'hacia la calle'}.
                </p>
            )}
            <Link href={`/tareas?tarea=${values.taskId}`} className="block text-sm font-semibold text-forest underline">
                ← Volver a Tareas
            </Link>
        </Panel>
    )
}