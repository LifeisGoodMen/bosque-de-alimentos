'use client'
import { useMemo, useState, useTransition } from 'react'
import type { Task, TaskAccess } from '@/types/tasks'
import { changeStatus, deleteTask, setPriority } from '@/lib/tasks/actions'
import { TaskCard } from './TaskCard'
import { TaskForm } from './TaskForm'
import { useClientToday } from '@/lib/tasks/status'

type Tab = 'not_started' | 'in_progress' | 'in_review' | 'completed' | 'priority'

// Las abiertas se ordenan por fecha de fin (las más urgentes primero, sin fecha al final)
const byDeadline = (a: Task, b: Task) =>
    (a.end_date_max ?? '9999-99-99').localeCompare(b.end_date_max ?? '9999-99-99')

interface Props {
    tasks: Task[]
    access: TaskAccess
    userId: string
    focusId: string | null   // tarea a abrir (viene del mapa)
}

export function TasksView({ tasks, access, userId, focusId }: Props) {
    // Si viene desde el mapa, se abre la pestaña de esa tarea
    const [tab, setTab] = useState<Tab>(() => tasks.find((t) => t.id === focusId)?.status ?? 'not_started')
    const [editing, setEditing] = useState<Task | 'new' | null>(null)
    // const [today, setToday] = useState('')
    const [err, setErr] = useState<string | null>(null)
    const [pending, start] = useTransition()

    // La fecha se calcula en el navegador (zona horaria del usuario), no en el servidor
    //useEffect(() => { setToday(todayLocal()) }, [])

    const today = useClientToday();

    const tabs: { key: Tab; label: string; list: Task[] }[] = useMemo(() => {
        const open = (s: Task['status']) => tasks.filter((t) => t.status === s).sort(byDeadline)
        return [
            { key: 'not_started', label: 'Sin iniciar', list: open('not_started') },
            { key: 'in_progress', label: 'En proceso', list: open('in_progress') },
            { key: 'in_review', label: access.manage ? 'Por aprobar' : 'En revisión', list: open('in_review') },
            { key: 'priority', label: '⭐ Prioritarias', list: tasks.filter((t) => t.is_priority && t.status !== 'completed').sort(byDeadline) },
            {
                key: 'completed', label: 'Terminadas',
                list: tasks.filter((t) => t.status === 'completed')
                    .sort((a, b) => (b.approved_at ?? '').localeCompare(a.approved_at ?? '')),
            },
        ]
    }, [tasks, access.manage])

    const current = tabs.find((t) => t.key === tab)!

    const run = (fn: () => Promise<{ error?: string }>) =>
        start(async () => {
            const res = await fn()
            setErr(res.error ?? null)
        })

    return (
        <div className="mx-auto max-w-2xl">
            {/* Pestañas con scroll horizontal */}
            <div className="sticky top-0 z-10 -mx-3 overflow-x-auto bg-paper px-3 py-2">
                <div className="flex w-max gap-2">
                    {tabs.map((t) => (
                        <button key={t.key} onClick={() => setTab(t.key)}
                            className={`min-h-11 whitespace-nowrap rounded-full border px-4 text-sm ${tab === t.key ? 'border-forest bg-forest font-semibold text-white' : 'border-line bg-ivory font-medium text-ink hover:border-forest'}`}>
                            {t.label} <span className="opacity-70">({t.list.length})</span>
                        </button>
                    ))}
                </div>
            </div>

            {err && (
                <p className="mb-2 flex items-center justify-between rounded-lg bg-red-50 p-3 text-sm text-red-700">
                    {err} <button onClick={() => setErr(null)}>✕</button>
                </p>
            )}

            <div className="space-y-3 pb-28">
                {current.list.length === 0 ? (
                    <p className="rounded-2xl border border-dashed border-stone-400 bg-ivory/60 p-8 text-center text-stone-600">No hay tareas en esta vista.</p>
                ) : (
                    current.list.map((t) => (
                        <TaskCard key={t.id} task={t} today={today} userId={userId}
                            canManage={access.manage} canExecute={access.execute} busy={pending}
                            autoOpen={t.id === focusId}
                            onEdit={() => setEditing(t)}
                            onPriority={() => run(() => setPriority(t.id, !t.is_priority))}
                            onStatus={(s) => run(() => changeStatus(t.id, s))}
                            onDelete={() => {
                                if (confirm(`¿Eliminar "${t.title}"?${t.pin ? ' Su pin también se elimina.' : ''}`)) run(() => deleteTask(t.id))
                            }} />
                    ))
                )}
            </div>

            {access.manage && (
                <button onClick={() => setEditing('new')}
                    className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-20 min-h-14 rounded-full bg-forest px-5 text-base font-semibold text-white shadow-lg hover:bg-action-hover">
                    ＋ Nueva tarea
                </button>
            )}

            {editing && (
                <TaskForm task={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />
            )}
        </div>
    )
}