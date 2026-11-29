'use client'
import { useState, useTransition } from 'react'
import { saveTask } from '@/lib/tasks/actions'
import type { Task } from '@/types/tasks'

const field = 'field'

export function TaskForm({ task, onClose }: { task: Task | null; onClose: () => void }) {
    const [pending, start] = useTransition()
    const [error, setError] = useState<string | null>(null)
    const [v, setV] = useState({
        title: task?.title ?? '',
        description: task?.description ?? '',
        tools: task?.tools ?? '',
        start: task?.start_date_min ?? '',
        end: task?.end_date_max ?? '',
        alert: String(task?.alert_days ?? 3),
        priority: task?.is_priority ?? false,
    })
    const set = <K extends keyof typeof v>(k: K, val: (typeof v)[K]) => setV((o) => ({ ...o, [k]: val }))
    const locked = !!task && (task.status === 'in_review' || task.status === 'completed')

    const submit = () => {
        setError(null)
        start(async () => {
            const res = await saveTask({
                id: task?.id,
                title: v.title,
                description: v.description,
                tools: v.tools,
                start_date_min: v.start || null,
                end_date_max: v.end || null,
                alert_days: Number(v.alert),
                is_priority: v.priority,
            })
            if (res.ok) onClose()
            else setError(res.error ?? 'Error')
        })
    }

    return (
        <div className="fixed inset-0 z-50 flex items-end bg-ink/55 sm:items-center sm:justify-center" onClick={onClose}>
            <div
                className="flex max-h-[92dvh] w-full flex-col rounded-t-3xl border border-line bg-ivory text-ink shadow-xl sm:max-w-lg sm:rounded-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between border-b border-line py-1 pl-4 pr-1">
                    <h2 className="font-display text-xl font-semibold">{task ? 'Editar tarea' : 'Nueva tarea'}</h2>
                    <button onClick={onClose} className="h-11 w-11 text-xl text-stone-500 hover:text-ink" aria-label="Cerrar">✕</button>
                </div>

                <div className="space-y-4 overflow-y-auto px-4 py-4">
                    <label className="block text-sm font-semibold text-ink">Nombre *
                        <input className={field} value={v.title} onChange={(e) => set('title', e.target.value)} />
                    </label>
                    <label className="block text-sm font-semibold text-ink">Descripción *
                        <textarea rows={4} className={field} value={v.description} onChange={(e) => set('description', e.target.value)} />
                    </label>
                    <label className="block text-sm font-semibold text-ink">Herramientas necesarias
                        <input className={field} placeholder="Pala, manguera…" value={v.tools} onChange={(e) => set('tools', e.target.value)} />
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                        <label className="block text-sm font-semibold text-ink">No empezar antes de
                            <input type="date" className={field} value={v.start} onChange={(e) => set('start', e.target.value)} />
                        </label>
                        <label className="block text-sm font-semibold text-ink">Terminar antes de
                            <input type="date" className={field} value={v.end} onChange={(e) => set('end', e.target.value)} />
                        </label>
                    </div>
                    {v.end && (
                        <label className="block text-sm font-semibold text-ink">Avisar con cuántos días de anticipación
                            <input inputMode="numeric" className={field} value={v.alert} onChange={(e) => set('alert', e.target.value)} />
                        </label>
                    )}
                    <label className={`flex min-h-11 items-center gap-3 text-base ${locked ? 'opacity-50' : ''}`}>
                        <input type="checkbox" className="h-5 w-5" disabled={locked} checked={v.priority}
                            onChange={(e) => set('priority', e.target.checked)} />
                        ⭐ Tarea prioritaria{locked && ' (bloqueada en revisión o terminada)'}
                    </label>
                </div>

                <div className="space-y-2 border-t px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                    {error && <p className="text-sm text-red-600">{error}</p>}
                    <div className="flex gap-2">
                        <button onClick={submit} disabled={pending}
                            className="btn btn-primary flex-1">
                            {pending ? 'Guardando…' : 'Guardar'}
                        </button>
                        <button onClick={onClose} disabled={pending} className="btn">Cancelar</button>
                    </div>
                </div>
            </div>
        </div>
    )
}