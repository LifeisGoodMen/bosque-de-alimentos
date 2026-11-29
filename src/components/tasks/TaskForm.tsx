'use client'
import { useState, useTransition } from 'react'
import { saveTask } from '@/lib/tasks/actions'
import type { Task } from '@/types/tasks'

const field = 'mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-base text-stone-900'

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
        <div className="fixed inset-0 z-50 flex items-end bg-black/50 sm:items-center sm:justify-center" onClick={onClose}>
            <div
                className="flex max-h-[92dvh] w-full flex-col rounded-t-2xl bg-white text-stone-900 sm:max-w-lg sm:rounded-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between border-b px-4 py-3">
                    <b className="text-lg">{task ? 'Editar tarea' : 'Nueva tarea'}</b>
                    <button onClick={onClose} className="h-11 w-11 text-xl text-stone-500" aria-label="Cerrar">✕</button>
                </div>

                <div className="space-y-4 overflow-y-auto px-4 py-4">
                    <label className="block text-sm font-medium">Nombre *
                        <input className={field} value={v.title} onChange={(e) => set('title', e.target.value)} />
                    </label>
                    <label className="block text-sm font-medium">Descripción *
                        <textarea rows={4} className={field} value={v.description} onChange={(e) => set('description', e.target.value)} />
                    </label>
                    <label className="block text-sm font-medium">Herramientas necesarias
                        <input className={field} placeholder="Pala, manguera…" value={v.tools} onChange={(e) => set('tools', e.target.value)} />
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                        <label className="block text-sm font-medium">No empezar antes de
                            <input type="date" className={field} value={v.start} onChange={(e) => set('start', e.target.value)} />
                        </label>
                        <label className="block text-sm font-medium">Terminar antes de
                            <input type="date" className={field} value={v.end} onChange={(e) => set('end', e.target.value)} />
                        </label>
                    </div>
                    {v.end && (
                        <label className="block text-sm font-medium">Avisar con cuántos días de anticipación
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
                            className="min-h-11 flex-1 rounded-lg bg-emerald-700 text-base font-medium text-white disabled:opacity-50">
                            {pending ? 'Guardando…' : 'Guardar'}
                        </button>
                        <button onClick={onClose} disabled={pending} className="min-h-11 rounded-lg border px-4 text-base">Cancelar</button>
                    </div>
                </div>
            </div>
        </div>
    )
}