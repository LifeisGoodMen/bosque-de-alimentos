'use client'
import type { Task } from '@/types/tasks'

interface Props {
    task: Task
    canManage: boolean
    canExecute: boolean
    userId: string
    busy: boolean
    onStatus: (s: Task['status']) => void
    className?: string
}

export function StatusActions({ task, canManage, canExecute, userId, busy, onStatus, className = 'px-3 pb-3' }: Props) {
    const isMine = task.submitted_by === userId

    if (canExecute && (task.status === 'not_started' || task.status === 'in_progress')) {
        return (
            <div className={`flex flex-wrap gap-2 ${className}`}>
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
        )
    }

    if (task.status === 'in_review' && canManage) {
        return (
            <div className={`flex gap-2 ${className}`}>
                <button onClick={() => onStatus('completed')} disabled={busy}
                    className="min-h-11 flex-1 rounded-lg bg-emerald-700 px-3 text-base font-medium text-white disabled:opacity-50">
                    ✔ Aprobar
                </button>
                <button onClick={() => onStatus('in_progress')} disabled={busy}
                    className="min-h-11 flex-1 rounded-lg border bg-white px-3 text-base text-stone-700 disabled:opacity-50">
                    ↩ Devolver
                </button>
            </div>
        )
    }

    if (task.status === 'in_review') {
        return (
            <div className={`space-y-2 ${className}`}>
                <p className="text-sm text-violet-700">Esperando aprobación de un gestor.</p>
                {canExecute && isMine && (
                    <button onClick={() => onStatus('in_progress')} disabled={busy}
                        className="min-h-11 w-full rounded-lg border bg-white text-base text-stone-700 disabled:opacity-50">
                        ↩ Deshacer (volver a En proceso)
                    </button>
                )}
            </div>
        )
    }

    if (task.status === 'completed' && canManage) {
        return (
            <div className={className}>
                <button onClick={() => onStatus('in_progress')} disabled={busy}
                    className="min-h-11 w-full rounded-lg border bg-white text-base text-stone-700 disabled:opacity-50">
                    ↺ Reabrir
                </button>
            </div>
        )
    }

    return null
}