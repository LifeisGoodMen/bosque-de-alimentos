'use client'
import Link from 'next/link'
import { useEffect, useState, useTransition } from 'react'
import { changeStatus, removeTaskPin } from '@/lib/tasks/actions'
import { STATUS_META, dateAlert, todayLocal } from '@/lib/tasks/status'
import { fmtDate } from '@/lib/map/format'
import { StatusActions } from '@/components/tasks/StatusActions'
import type { Task } from '@/types/tasks'
import { Panel } from './Panel'

interface Props {
    task: Task
    canManage: boolean
    canExecute: boolean
    userId: string
    onMove: () => void
    onClose: () => void
}

export function PinDetail({ task, canManage, canExecute, userId, onMove, onClose }: Props) {
    const [pending, start] = useTransition()
    const [error, setError] = useState<string | null>(null)
    const [today, setToday] = useState('')
    useEffect(() => { setToday(todayLocal()) }, [])

    const meta = STATUS_META[task.status]
    const alert = today ? dateAlert(task, today) : null

    const run = (fn: () => Promise<{ error?: string }>) =>
        start(async () => { setError((await fn()).error ?? null) })

    const removePin = () => {
        if (confirm('¿Quitar el pin del mapa? La tarea se conserva.')) run(() => removeTaskPin(task.id))
    }

    return (
        <Panel
            title="Tarea"
            onClose={onClose}
            footer={
                canManage ? (
                    <div className="flex gap-2">
                        <button onClick={onMove} disabled={pending} className="min-h-11 flex-1 rounded-lg border text-base">📍 Mover pin</button>
                        <button onClick={removePin} disabled={pending}
                            className="min-h-11 rounded-lg border border-red-300 px-3 text-base text-red-600">Quitar pin</button>
                    </div>
                ) : undefined
            }
        >
            <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1 text-lg font-semibold leading-tight">{task.title}</div>
                {task.is_priority && <span className="text-xl">⭐</span>}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className={`rounded-full px-2 py-0.5 font-medium ${meta.badge}`}>{meta.label}</span>
                {alert && (
                    <span className={`rounded-full px-2 py-0.5 font-medium ${alert.level === 'overdue' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'}`}>
                        ⏰ {alert.text}
                    </span>
                )}
                {task.end_date_max && <span className="text-stone-500">Fin: {fmtDate(task.end_date_max)}</span>}
            </div>

            <p className="whitespace-pre-wrap text-sm text-stone-800">{task.description}</p>
            {task.tools && <p className="text-sm"><span className="text-stone-500">Herramientas:</span> {task.tools}</p>}

            <StatusActions task={task} canManage={canManage} canExecute={canExecute} userId={userId}
                busy={pending} onStatus={(s) => run(() => changeStatus(task.id, s))} className="" />

            {error && <p className="text-sm text-red-600">{error}</p>}

            <Link href={`/tareas?tarea=${task.id}`}
                className="flex min-h-11 items-center justify-center rounded-lg border bg-white text-base text-emerald-800">
                📋 Ver en Tareas
            </Link>
        </Panel>
    )
}