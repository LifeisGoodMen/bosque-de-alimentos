'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { STATUS_META, dateAlert, daysLeft } from '@/lib/tasks/status'
import { fmtDate } from '@/lib/map/format'
import type { Task } from '@/types/tasks'
import { StatusActions } from './StatusActions'

interface Props {
    task: Task
    today: string               // vacío hasta que el navegador calcula la fecha
    canManage: boolean
    canExecute: boolean
    userId: string
    busy: boolean
    autoOpen: boolean           // viene desde el mapa (?tarea=)
    onEdit: () => void
    onDelete: () => void
    onPriority: () => void
    onStatus: (s: Task['status']) => void
}

export function TaskCard({
    task, today, canManage, canExecute, userId, busy, autoOpen, onEdit, onDelete, onPriority, onStatus,
}: Props) {
    const [open, setOpen] = useState(autoOpen)
    const ref = useRef<HTMLElement>(null)
    useEffect(() => { if (autoOpen) ref.current?.scrollIntoView({ block: 'center' }) }, [autoOpen])

    const meta = STATUS_META[task.status]
    const alert = today ? dateAlert(task, today) : null
    const stripe = alert?.level === 'overdue' ? '#dc2626' : alert?.level === 'soon' ? '#f59e0b' : meta.dot
    const locked = task.status === 'in_review' || task.status === 'completed'
    const showMapLink = !!task.pin && task.status !== 'completed'

    return (
        <article
            ref={ref}
            className={`overflow-hidden rounded-xl border shadow-sm ${alert?.level === 'overdue' ? 'border-red-300 bg-red-50'
                : alert?.level === 'soon' ? 'border-amber-300 bg-amber-50'
                    : 'border-stone-200 bg-white'} ${autoOpen ? 'ring-2 ring-blue-500' : ''}`}
            style={{ borderLeft: `8px solid ${stripe}` }}
        >
            <div className="flex items-start gap-1 p-3">
                <button onClick={() => setOpen((o) => !o)} className="min-w-0 flex-1 text-left">
                    <h3 className="text-base font-semibold leading-snug">{task.title}</h3>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
                        <span className={`rounded-full px-2 py-0.5 font-medium ${meta.badge}`}>{meta.label}</span>
                        {alert && (
                            <span className={`rounded-full px-2 py-0.5 font-medium ${alert.level === 'overdue' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'}`}>
                                ⏰ {alert.text}
                            </span>
                        )}
                        {task.end_date_max && (
                            <span className="text-stone-500">
                                Fin: {fmtDate(task.end_date_max)}
                                {today && task.status !== 'completed' && ` (${daysLeft(task.end_date_max, today)} d)`}
                            </span>
                        )}
                        {task.pin && <span className="text-stone-500">📍 {task.pin.bed_code}</span>}
                    </div>
                </button>

                {canManage && !locked ? (
                    <button onClick={onPriority} disabled={busy}
                        className="h-11 w-11 shrink-0 text-2xl disabled:opacity-40"
                        aria-label={task.is_priority ? 'Quitar prioridad' : 'Marcar prioritaria'}>
                        {task.is_priority ? '⭐' : '☆'}
                    </button>
                ) : task.is_priority ? (
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center text-2xl">⭐</span>
                ) : null}
            </div>

            <StatusActions task={task} canManage={canManage} canExecute={canExecute} userId={userId}
                busy={busy} onStatus={onStatus} />

            {showMapLink && (
                <div className="px-3 pb-3">
                    <Link href={`/mapa?tarea=${task.id}`}
                        className="flex min-h-11 items-center justify-center rounded-lg border bg-white text-base text-emerald-800">
                        📍 Ver en el mapa
                    </Link>
                </div>
            )}

            {open && (
                <div className="space-y-2 border-t px-3 py-3 text-sm">
                    <p className="whitespace-pre-wrap text-stone-800">{task.description}</p>
                    {task.tools && <p><span className="text-stone-500">Herramientas:</span> {task.tools}</p>}
                    {task.start_date_min && <p><span className="text-stone-500">No empezar antes del</span> {fmtDate(task.start_date_min)}</p>}
                    {canManage && task.status !== 'completed' && (
                        <Link href={`/mapa?ubicar=${task.id}`}
                            className="flex min-h-11 items-center justify-center rounded-lg border bg-white text-base">
                            📍 {task.pin ? 'Mover pin en el mapa' : 'Ubicar en el mapa'}
                        </Link>
                    )}
                    {canManage && (
                        <div className="flex gap-2 pt-1">
                            <button onClick={onEdit} disabled={busy} className="min-h-11 flex-1 rounded-lg border text-base">Editar</button>
                            <button onClick={onDelete} disabled={busy}
                                className="min-h-11 rounded-lg border border-red-300 px-4 text-base text-red-600">Eliminar</button>
                        </div>
                    )}
                </div>
            )}
        </article>
    )
}