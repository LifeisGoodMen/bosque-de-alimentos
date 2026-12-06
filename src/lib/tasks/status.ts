import type { Task, TaskStatus } from '@/types/tasks'
import { useSyncExternalStore } from 'react';

export const STATUS_META: Record<TaskStatus, { label: string; badge: string; dot: string }> = {
    not_started: { label: 'Sin iniciar', badge: 'bg-stone-100 text-stone-700', dot: 'var(--status-not-started)' },
    in_progress: { label: 'En proceso', badge: 'bg-blue-100 text-blue-800', dot: 'var(--status-in-progress)' },
    in_review: { label: 'Pendiente de revisión', badge: 'bg-violet-100 text-violet-800', dot: 'var(--status-in-review)' },
    completed: { label: 'Terminada', badge: 'bg-emerald-100 text-emerald-800', dot: 'var(--status-completed)' },
}

export type DateAlert = { level: 'overdue' | 'soon'; text: string } | null


const emptySubscribe = () => () => { };

export function useClientToday() {
    return useSyncExternalStore(
        emptySubscribe,
        () => todayLocal(),
        () => ''
    );
}

const DAY = 86_400_000
const asUTC = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10))

/** Fecha de hoy ('YYYY-MM-DD') en la zona horaria del navegador, no la del servidor. */
export function todayLocal(): string {
    const d = new Date()
    const p = (n: number) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

const plural = (n: number) => (n === 1 ? '1 día' : `${n} días`)

/**
 * Aviso de fecha de fin. Solo para tareas NO terminadas y con fecha de fin.
 * Rojo si ya pasó; ámbar si faltan `alert_days` o menos. Nunca cambia estado ni prioridad.
 */
export function dateAlert(t: Pick<Task, 'status' | 'end_date_max' | 'alert_days'>, today: string): DateAlert {
    if (t.status === 'completed' || !t.end_date_max) return null
    const days = Math.round((asUTC(t.end_date_max) - asUTC(today)) / DAY)
    if (days < 0) return { level: 'overdue', text: `Vencida hace ${plural(-days)}` }
    if (days === 0) return { level: 'soon', text: 'Vence hoy' }
    if (days <= t.alert_days) return { level: 'soon', text: `Vence en ${plural(days)}` }
    return null
}


/** Días restantes hasta `endDate` ('YYYY-MM-DD') desde `today` ('YYYY-MM-DD'). */
export function daysLeft(endDate: string, today: string): number {
    return Math.round((asUTC(endDate) - asUTC(today)) / DAY)
}