'use client'
import { useState } from 'react'
import { STATUS_META, dateAlert } from '@/lib/tasks/status'
import { fmtDate } from '@/lib/map/format'
import type { Task } from '@/types/tasks'

interface Props {
    task: Task
    today: string               // vacío hasta que el navegador calcula la fecha
    canManage: boolean
    busy: boolean
    canExecute: boolean
    userId: string
    onStatus: (s: Task['status']) => void
    onEdit: () => void
    onDelete: () => void
    onPriority: () => void
}

export function TaskCard({ task, today, canManage, canExecute, busy, userId, onEdit, onDelete, onPriority, onStatus }: Props) {
    const [open, setOpen] = useState(false)
    const meta = STATUS_META[task.status]
    const alert = today ? dateAlert(task, today) : null
    const stripe =
        alert?.level === 'overdue' ? '#dc2626' : alert?.level === 'soon' ? '#f59e0b' : meta.dot
    const locked = task.status === 'in_review' || task.status === 'completed'
    const isMine = task.submitted_by === userId
    return (
        <article
            className={`overflow-hidden rounded-xl border shadow-sm ${alert?.level === 'overdue' ? 'border-red-300 bg-red-50'
                : alert?.level === 'soon' ? 'border-amber-300 bg-amber-50'
                    : 'border-stone-200 bg-white'}`}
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
                        {task.end_date_max && <span className="text-stone-500">Fin: {fmtDate(task.end_date_max)}</span>}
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

            {/* Botones de flujo: visibles sin expandir la tarjeta */}
            {canExecute && (task.status === 'not_started' || task.status === 'in_progress') && (
                <div className="flex flex-wrap gap-2 px-3 pb-3">
                    {task.status === 'not_started' ? (
                        <button onClick={() => onStatus('in_progress')} disabled={busy}
                            className="min-h-11 flex-1 rounded-lg bg-blue-600 px-3 text-base font-medium text-white disabled:opacity-50">
                            ▶ Empezar
                        </button>
                    ) : (
                        <button onClick={() => onStatus('not_started')} disabled={busy}
                            className="min-h-11 rounded-lg border bg-white px-3 text-base text-stone-700 disabled:opacity-50">
                            ↩ Sin iniciar
                        </button>
                    )}
                    {canManage ? (
                        <button onClick={() => onStatus('completed')} disabled={busy}
                            className="min-h-11 flex-1 rounded-lg bg-emerald-700 px-3 text-base font-medium text-white disabled:opacity-50">
                            ✔ Completar
                        </button>
                    ) : (
                        <button onClick={() => onStatus('in_review')} disabled={busy}
                            className="min-h-11 flex-1 rounded-lg bg-violet-600 px-3 text-base font-medium text-white disabled:opacity-50">
                            ✔ Marcar completada
                        </button>
                    )}
                </div>
            )}

            {task.status === 'in_review' && canManage && (
                <div className="flex gap-2 px-3 pb-3">
                    <button onClick={() => onStatus('completed')} disabled={busy}
                        className="min-h-11 flex-1 rounded-lg bg-emerald-700 px-3 text-base font-medium text-white disabled:opacity-50">
                        ✔ Aprobar
                    </button>
                    <button onClick={() => onStatus('in_progress')} disabled={busy}
                        className="min-h-11 flex-1 rounded-lg border bg-white px-3 text-base text-stone-700 disabled:opacity-50">
                        ↩ Devolver
                    </button>
                </div>
            )}

            {task.status === 'in_review' && !canManage && (
                <div className="space-y-2 px-3 pb-3">
                    <p className="text-sm text-violet-700">Esperando aprobación de un gestor.</p>
                    {canExecute && isMine && (
                        <button onClick={() => onStatus('in_progress')} disabled={busy}
                            className="min-h-11 w-full rounded-lg border bg-white text-base text-stone-700 disabled:opacity-50">
                            ↩ Deshacer (volver a En proceso)
                        </button>
                    )}
                </div>
            )}

            {canManage && task.status === 'completed' && (
                <div className="px-3 pb-3">
                    <button onClick={() => onStatus('in_progress')} disabled={busy}
                        className="min-h-11 w-full rounded-lg border bg-white text-base text-stone-700 disabled:opacity-50">
                        ↺ Reabrir
                    </button>
                </div>
            )}


            {open && (
                <div className="space-y-2 border-t px-3 py-3 text-sm">
                    <p className="whitespace-pre-wrap text-stone-800">{task.description}</p>
                    {task.tools && <p><span className="text-stone-500">Herramientas:</span> {task.tools}</p>}
                    {task.start_date_min && <p><span className="text-stone-500">No empezar antes del</span> {fmtDate(task.start_date_min)}</p>}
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